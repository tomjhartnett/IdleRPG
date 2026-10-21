// Survey: does ".encounter-rating" (Your odds) wrap below ".encounter-identity" in the encounter header?
// usage: node tools/audit/odds-wrap/survey.mjs [--out <dir>] [--label before|after] [--fights N] [--port P] [--sizes 390x844,1280x720,...]
//        [--fight-timeout 45] seconds without a new distinct encounter before it is recorded as stalled and the page reloaded
//        [--max-minutes 40] whole-run watchdog: writes partial results.json, kills only PIDs this script started, exits non-zero
// Starts `ng serve` itself on --port (default 4530) and a headless chrome; kills both by PID at the end (also on error).
// Output: <out>/<label>/results.json (rewritten after each size; partial:true until done) and <out>/<label>/shots/<size>-<n>.jpg.
// Refuses to run if <out>/<label>/results.json already exists (pick another --label/--out). out/ is git-ignored.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const out = resolve(arg('--out', join(here, 'out')));
const label = arg('--label', 'before');
const fights = Number(arg('--fights', 30));
const port = Number(arg('--port', 4530));
const sizes = arg('--sizes', '390x844,900x700,1280x720,1366x768,1920x1080,2560x1440').split(',');
const fightTimeout = Number(arg('--fight-timeout', 45)) * 1000;
const maxMinutes = Number(arg('--max-minutes', 40));
const dir = join(out, label);
const CM = `(window.ng.getComponent(document.querySelector('app-combat-page'))).combatManagerService`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmo = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout: ' + what)), ms))]);

let server, bserver, browser;
const results = [];
function killPid(pid) { if (pid) spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' }); }
function stopServer() { if (server?.pid) killPid(server.pid); server = null; }
function stopBrowserProc() { const p = bserver?.process?.(); if (p?.pid && p.exitCode === null) killPid(p.pid); bserver = null; }
function writeResults(partial) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'results.json'), JSON.stringify({ label, fights, date: new Date().toISOString(), partial, results }, null, 1));
}
process.on('exit', () => { stopBrowserProc(); stopServer(); });
const watchdog = setTimeout(() => {
  console.error(`watchdog: ${maxMinutes} min exceeded, writing partial results and exiting`);
  try { writeResults(true); } catch {}
  stopBrowserProc(); stopServer();
  process.exit(2);
}, maxMinutes * 60000);

async function startDev() {
  server = spawn(`npx ng serve --port ${port}`, { cwd: root, shell: true, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let log = '';
  server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d));
  const t0 = Date.now();
  while (Date.now() - t0 < 300000) {
    try { if ((await fetch(`http://localhost:${port}/`)).ok) return; } catch {}
    await sleep(2000);
  }
  throw new Error('dev server did not start: ' + log.slice(-500));
}

// Runs in the page: measure the encounter header.
const MEASURE = () => {
  const q = (s) => document.querySelector(s);
  const hdr = q('app-encounter-panel .encounter-header');
  if (!hdr) return null;
  const idn = q('app-encounter-panel .encounter-identity'), rat = q('app-encounter-panel .encounter-rating');
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  const name = q('app-encounter-panel .monster-name')?.textContent?.trim() ?? '';
  const tier = q('app-encounter-panel .tier-badge')?.textContent?.trim() ?? '';
  const rare = q('app-encounter-panel .rare-tag');
  const hb = box(hdr), ib = box(idn), rb = box(rat);
  return {
    sig: [name, tier, q('app-encounter-panel .monster-meta')?.textContent?.trim(), !!rare].join('|'),
    wrapped: rb.y >= ib.y + ib.h - 1,
    parts: {
      nameLength: name.length, tier, rare: !!rare, goblinTimer: !!rare && /escapes in/.test(rare.textContent),
      lootChip: !!q('app-encounter-panel .loot-chip'), dangerChip: q('app-encounter-panel .danger-chip')?.textContent?.trim() ?? '',
      dangerIcon: !!q('app-encounter-panel .danger-icon'), affixes: document.querySelectorAll('app-encounter-panel .affix').length,
    },
    widths: {
      header: hb.w, identity: ib.w, rating: rb.w, name: box(q('app-encounter-panel .monster-name'))?.w, rareTag: box(rare)?.w ?? 0,
      lootChip: box(q('app-encounter-panel .loot-chip'))?.w ?? 0, dangerChip: box(q('app-encounter-panel .danger-chip'))?.w ?? 0,
      identityRowCount: new Set([...idn.children].map((c) => Math.round(c.getBoundingClientRect().y))).size,
    },
    tops: { identity: ib.y, rating: rb.y },
  };
};

// Fresh save slot, tutorials skipped, fast speed, then the target viewport.
async function setup(ctx, size) {
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await page.goto(`http://localhost:${port}/`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('.save-slot').first().locator('.slot-main').first().click();
  await page.locator('.select-class-btn').first().click();
  await page.locator('app-header').waitFor();
  for (let i = 0; i < 4; i++) {
    const skip = page.getByRole('button', { name: /^\s*Skip All\s*$/ });
    if (!(await skip.first().isVisible({ timeout: 1500 }).catch(() => false))) break;
    await skip.first().click();
    await page.getByRole('button', { name: /Click again/ }).first().click().catch(() => {});
    await sleep(300);
  }
  await page.evaluate(`(window.ng.getComponent(document.querySelector('app-root'))).tutorialService.skipAllTutorials()`).catch(() => {});
  await page.waitForSelector('app-combat-page');
  const fast = page.locator('[data-test="fast-toggle"]');
  if ((await fast.count()) && !(await fast.isChecked())) await fast.click();
  await page.evaluate(`${CM}.setSpeed(5)`).catch(() => {});
  const [w, h] = size.split('x').map(Number);
  await page.setViewportSize({ width: w, height: h }); await sleep(500);
  return page;
}

async function runSize(size) {
  const [w] = size.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 }); // set up at desktop size (menu differs on phones), then resize
  let page = await tmo(setup(ctx, size), 90000, 'setup');
  mkdirSync(join(dir, 'shots'), { recursive: true });
  if (w < 900 || (await page.evaluate(() => document.querySelector('app-encounter-panel .encounter-header')?.getBoundingClientRect().width ?? 0)) === 0) { console.log(size + ': unsupported (game shows "needs a wider window", min 900px)'); await ctx.close(); return { size, unsupported: 'game blocks widths under 900px', encounters: 0 }; }
  const recs = []; const stalledRecs = []; const seen = new Set(); const t0 = Date.now(); let lastNew = Date.now();
  while (recs.length < fights && Date.now() - t0 < 12 * 60000) {
    const m = await tmo(page.evaluate(MEASURE), 5000, 'measure').catch(() => null);
    if (m && !seen.has(m.sig)) {
      seen.add(m.sig); lastNew = Date.now();
      const n = String(recs.length + 1).padStart(2, '0');
      const file = `shots/${size}-${n}.jpg`;
      await tmo(page.locator('app-encounter-panel .encounter-header').screenshot({ path: join(dir, file), type: 'jpeg', quality: 55, timeout: 5000 }), 8000, 'shot').catch(() => {});
      recs.push({ n: recs.length + 1, shot: file, ...m });
    } else if (Date.now() - lastNew > fightTimeout) {
      const file = `shots/${size}-stalled-${String(stalledRecs.length + 1).padStart(2, '0')}.jpg`;
      await tmo(page.screenshot({ path: join(dir, file), type: 'jpeg', quality: 50, fullPage: true, timeout: 8000 }), 12000, 'stall shot').catch(() => {});
      const overlayText = await tmo(page.evaluate(() => [...document.querySelectorAll('[role=dialog],.modal,.overlay,.backdrop,[class*=modal],[class*=overlay]')].map((e) => e.innerText?.trim()).filter(Boolean).join(' || ').slice(0, 600)), 4000, 'stall text').catch(() => '');
      stalledRecs.push({ stalled: true, n: recs.length + 1, shot: file, overlayText });
      console.log(`${size}: stalled after ${recs.length} encounters (stall ${stalledRecs.length}), reloading`);
      await page.close({ runBeforeUnload: false }).catch(() => {});
      try { page = await tmo(setup(ctx, size), 90000, 'setup after stall'); } catch (e) { console.log(size + ': re-setup failed: ' + String(e).slice(0, 120)); break; }
      lastNew = Date.now();
    }
    await sleep(120);
  }
  await ctx.close().catch(() => {});
  const wrapped = recs.filter((r) => r.wrapped).length;
  console.log(`${size}: ${recs.length} encounters, ${wrapped} wrapped, ${stalledRecs.length} stalled`);
  return { size, encounters: recs.length, wrapped, stalled: stalledRecs.length, wrapRate: recs.length ? +(wrapped / recs.length).toFixed(3) : null, recs, stalledRecs };
}

try {
  if (existsSync(join(dir, 'results.json'))) { console.error(`${join(dir, 'results.json')} already exists; pick another --label/--out`); clearTimeout(watchdog); process.exit(3); }
  mkdirSync(dir, { recursive: true });
  if (!args.includes('--reuse')) await startDev(); // --reuse: a dev server is already on --port
  bserver = await chromium.launchServer({ channel: 'chrome', headless: true });
  browser = await chromium.connect(bserver.wsEndpoint());
  console.log(`pids: server=${server?.pid ?? 'none'} browser=${bserver.process().pid}`);
  for (const s of sizes) { results.push(await runSize(s)); writeResults(true); }
  writeResults(false);
} catch (e) {
  console.error(String(e).slice(0, 600)); process.exitCode = 1;
} finally {
  clearTimeout(watchdog);
  try { await browser?.close(); } catch {}
  stopBrowserProc();
  stopServer();
}
