// Survey: does ".encounter-rating" (Your odds) wrap below ".encounter-identity" in the encounter header?
// usage: node tools/audit/odds-wrap/survey.mjs [--out <dir>] [--label before|after] [--fights N] [--port P] [--sizes 390x844,1280x720,...]
// Starts `ng serve` itself on --port (default 4530), kills its process tree by PID at the end (also on error).
// Output: <out>/<label>/results.json and <out>/<label>/shots/<size>-<n>.jpg (header crop per distinct encounter).
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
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
const dir = join(out, label);
const CM = `(window.ng.getComponent(document.querySelector('app-combat-page'))).combatManagerService`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let server;
function stopServer() {
  if (!server?.pid) return;
  spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  server = null;
}
process.on('exit', stopServer);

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

async function runSize(browser, size) {
  const [w, h] = size.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 }); // set up at desktop size (menu differs on phones), then resize
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  const url = `http://localhost:${port}/`;
  await page.goto(url);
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
  if (args.includes('--debug')) { console.log(size, 'url', page.url(), 'panel', await page.locator('app-encounter-panel').count(), 'hdr', await page.locator('.encounter-header').count(), 'phase', await page.evaluate(`${CM}.phase`).catch(e=>String(e).slice(0,80))); await page.screenshot({ path: join(dir, 'debug.png') }); }
  await page.setViewportSize({ width: w, height: h }); await sleep(500);
  if (args.includes('--debug')) await page.screenshot({ path: join(dir, 'debug-resized.png') });
  mkdirSync(join(dir, 'shots'), { recursive: true });
  if (w < 900 || (await page.evaluate(() => document.querySelector('app-encounter-panel .encounter-header')?.getBoundingClientRect().width ?? 0)) === 0) { console.log(size + ': unsupported (game shows "needs a wider window", min 900px)'); await ctx.close(); return { size, unsupported: 'game blocks widths under 900px', encounters: 0 }; }
  const recs = []; const seen = new Set(); const t0 = Date.now();
  while (recs.length < fights && Date.now() - t0 < 12 * 60000) {
    const m = await page.evaluate(MEASURE).catch(() => null);
    if (m && !seen.has(m.sig)) {
      seen.add(m.sig);
      const n = String(recs.length + 1).padStart(2, '0');
      const file = `shots/${size}-${n}.jpg`;
      await page.locator('app-encounter-panel .encounter-header').screenshot({ path: join(dir, file), type: 'jpeg', quality: 55 }).catch(() => {});
      recs.push({ n: recs.length + 1, shot: file, ...m });
    }
    await sleep(120);
  }
  await ctx.close();
  const wrapped = recs.filter((r) => r.wrapped).length;
  console.log(`${size}: ${recs.length} encounters, ${wrapped} wrapped`);
  return { size, encounters: recs.length, wrapped, wrapRate: recs.length ? +(wrapped / recs.length).toFixed(3) : null, recs };
}

let browser;
try {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  if (!args.includes('--reuse')) await startDev(); // --reuse: a dev server is already on --port
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const results = [];
  for (const s of sizes) results.push(await runSize(browser, s));
  writeFileSync(join(dir, 'results.json'), JSON.stringify({ label, fights, date: new Date().toISOString(), results }, null, 1));
} catch (e) {
  console.error(String(e).slice(0, 600)); process.exitCode = 1;
} finally {
  try { await browser?.close(); } catch {}
  stopServer();
}
