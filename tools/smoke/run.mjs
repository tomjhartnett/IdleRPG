// End-to-end smoke test: builds a development bundle once (no watch, no ng serve), serves it with a small static server + headless Chrome over the DevTools protocol (no window, no extra deps).
// The assertions use window.ng (Angular debug API), which production builds lack, hence the development bundle.
// usage: node tools/smoke/run.mjs [--port N] [--keep-shots] [--play-sec N] [--speed 1|5]
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, openSync, closeSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import http from 'node:http';
import { extname, normalize, sep } from 'node:path';
import { statSync } from 'node:fs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = join(root, 'tools/smoke/out');
const args = process.argv.slice(2);
const argVal = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const keepShots = args.includes('--keep-shots');
const playSec = Number(argVal('--play-sec', 30));
const BUILD_TIMEOUT_MS = 8 * 60 * 1000; // generous limit for the one development build
const SMOKE_OUT_PATH = 'dist/smoke'; // smoke-only output folder
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Console errors / exceptions matching these are ignored. Keep this list short and documented in README.md.
const ALLOW = [
  // Missing static files (favicon, optional art) are reported by Chrome as console errors.
  /Failed to load resource/,
];

const freePort = () => new Promise((res, rej) => {
  const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); s.on('error', rej);
});
const killTree = (p) => { if (p?.pid) { try { spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); } catch {} } };

const failures = []; const problems = []; const steps = [];
const check = (ok, msg) => { steps.push(`${ok ? 'PASS' : 'FAIL'} ${msg}`);  console.log(steps[steps.length-1]); if (!ok) failures.push(msg); };

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8', '.map': 'application/json',
};
// Static server for the built app; unknown paths fall back to index.html (SPA).
function startStatic(dir, port) {
  const server = http.createServer((req, res) => {
    let p;
    try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    let file = normalize(join(dir, p));
    if (file !== dir && !file.startsWith(dir + sep)) { res.writeHead(403).end(); return; }
    let ok = false;
    try { ok = statSync(file).isFile(); } catch {}
    if (!ok) { if (extname(p)) { res.writeHead(404).end(); return; } file = join(dir, 'index.html'); }
    try {
      const body = readFileSync(file);
      res.writeHead(200, { 'Content-Type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(body);
    } catch { res.writeHead(500).end(); }
  });
  return new Promise((res, rej) => { server.on('error', rej); server.listen(port, '127.0.0.1', () => res(server)); });
}

// One development build, no watch. Rejects with the last output lines on a non-zero exit or the time limit.
function buildDev() {
  const ng = join(root, 'node_modules/@angular/cli/bin/ng.js');
  console.log(`building development bundle into ${SMOKE_OUT_PATH} (limit ${BUILD_TIMEOUT_MS / 1000}s)`);
  return new Promise((res, rej) => {
    const t0 = Date.now(); let tail = '';
    buildProc = spawn(process.execPath, [ng, 'build', '--configuration', 'development', '--output-path', SMOKE_OUT_PATH],
      { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    const onData = (d) => { tail = (tail + d.toString()).slice(-4000); };
    buildProc.stdout.on('data', onData); buildProc.stderr.on('data', onData);
    const lastLines = () => tail.replace(/\x1b\[[0-9;]*m/g, '').trim().split('\n').slice(-25).join('\n');
    const timer = setTimeout(() => { killTree(buildProc); rej(new Error(`dev build exceeded ${BUILD_TIMEOUT_MS / 1000}s\n` + lastLines())); }, BUILD_TIMEOUT_MS);
    buildProc.on('error', (e) => { clearTimeout(timer); rej(e); });
    buildProc.on('exit', (code) => {
      clearTimeout(timer);
      if (code === 0) { console.log(`dev build done in ${Math.round((Date.now() - t0) / 1000)}s`); res(); }
      else rej(new Error(`dev build failed (exit ${code})\n` + lastLines()));
    });
  });
}

let server, chrome, ws, buildProc, cleaned = false;
function cleanup() {
  if (cleaned) return; cleaned = true;
  try { ws?.close(); } catch {}
  killTree(chrome);
  killTree(buildProc);
  try { server?.close(); server?.closeAllConnections?.(); } catch {}
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(sig, () => { cleanup(); process.exit(130); });

async function main() {
  try { rmSync(out, { recursive: true, force: true }); } catch {}
  mkdirSync(out, { recursive: true });
  const port = Number(argVal('--port', 0)) || await freePort();
  await buildDev();
  let dist = join(root, SMOKE_OUT_PATH);
  if (existsSync(join(dist, 'browser', 'index.html'))) dist = join(dist, 'browser');
  if (!existsSync(join(dist, 'index.html'))) throw new Error(`${dist} has no index.html after the build`);
  server = await startStatic(normalize(dist), port);
  console.log(`serving ${dist} on 127.0.0.1:${port}`);
  const url = `http://127.0.0.1:${port}/`;

  const dbgPort = await freePort();
  const profile = join(out, 'chrome-profile');
  const chromePath = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
  if (!chromePath) throw new Error('Chrome not found; set CHROME_PATH');
  chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--window-size=1400,900', 'about:blank'], { stdio: 'ignore', windowsHide: true });
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${dbgPort}/json`)).json()).find((t) => t.type === 'page'); } catch {}
    if (!target) await sleep(200);
  }
  if (!target) throw new Error('Chrome did not start');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      problems.push('EXC ' + (d.exception?.description?.split('\n')[0] ?? d.text));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      problems.push('ERR ' + msg.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
    }
    if (msg.method === 'Page.javascriptDialogOpening') ws.send(JSON.stringify({ id: 900000 + (++id), method: 'Page.handleJavaScriptDialog', params: { accept: true } })); // Skip All uses confirm()
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') problems.push('LOG ' + msg.params.entry.text + ' ' + (msg.params.entry.url ?? ''));
  });
  const send = (method, params = {}) => new Promise((r, rej) => { const i = ++id; pending.set(i, r); setTimeout(() => rej(new Error('CDP timeout: ' + method)), 30000); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => {
    const r = (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result;
    if (r?.exceptionDetails) throw new Error('eval failed: ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
    return r?.result?.value;
  };
  await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable');
  const size = (w, h = 900) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  let shotN = 0;
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${String(++shotN).padStart(2, '0')}-${name}.png`), Buffer.from(r.result.data, 'base64'));
  };
  // Click the visible element matching selector whose text includes `text` (case-insensitive).
  const click = (sel, text = '') => ev(`(() => { const t=${JSON.stringify(text.toLowerCase())};
    const el=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.offsetParent!==null && e.textContent.toLowerCase().includes(t));
    if(!el) return false; el.click(); return true; })()`);
  const waitFor = async (expr, ms = 10000) => { const s = Date.now(); while (Date.now() - s < ms) { if (await ev(expr)) return true; await sleep(250); } return false; };
  const level = async () => ev(`(() => { const m=document.querySelector('.player-summary .summary-item')?.textContent.match(/Lv\\s*([\\d.,]+)/); return m ? parseInt(m[1].replace(/,/g,'')) : null; })()`);
  const slotText = () => ev(`document.querySelector('.save-slot .save-title')?.textContent ?? null`);

  await size(1400); await send('Page.navigate', { url });
  check(await waitFor(`!!document.querySelector('.save-slot')`, 30000), 'menu renders save slots');
  await shot('menu');

  // New game in slot 1, pick a class
  check(await click('.save-slot .slot-main', 'slot 1'), 'click Slot 1 (new game)');
  check(await waitFor(`!!document.querySelector('.class-card')`), 'class selection shown');
  await shot('class-select');
  check(await click('.select-class-btn'), 'select first class');
  check(await waitFor(`!!document.querySelector('app-header')`, 15000), 'game screen shown');
  await sleep(1500);

  // Skip tutorials (repeat, as new ones may appear on unlocks)
  // "Skip All" is a two-step in-page confirm: the first click turns it into "... Click again".
  const skipTutorials = async () => {
    for (let i = 0; i < 4; i++) {
      if (!(await click('button', 'skip all'))) break;
      await sleep(300);
      await click('button', 'click again');
      await sleep(400);
    }
  };
  await skipTutorials();
  await shot('game-start');
  check(await waitFor(`!!document.querySelector('app-combat-page')`), 'combat page present');

  // fast mode via the header toggle (on by default; --speed 1 leaves it off)
  const wantFast = argVal('--speed', '5') !== '1';
  check(await ev(`(() => { const t=document.querySelector('[data-test="fast-toggle"]'); if(!t) return false; if(t.checked!==${wantFast}) t.click(); return t.checked===${wantFast}; })()`), 'fast mode ' + (wantFast ? 'on (5x)' : 'off (1x)'));
  const lvl0 = await level();
  check(lvl0 !== null, `read starting level (${lvl0})`);
  // Hands off: with the default loot settings the idle loop must keep fighting without clicks.
  for (let s = 0; s < playSec; s++) { await sleep(1000); if (s % 5 === 4) await skipTutorials(); }
  await shot('after-play');
  const lvl1 = await level();
  check(lvl1 !== null && lvl1 >= lvl0 + 3, `idle loop progressed unattended: level rose by 3+ (${lvl0} -> ${lvl1})`);

  // Layout: no horizontal overflow on combat page at 1400 and 400
  for (const w of [1400, 400]) {
    await size(w); await sleep(600);
    const o = await ev(`({sw: document.documentElement.scrollWidth, iw: window.innerWidth})`);
    const msg = `no horizontal overflow at ${w}px (scrollWidth ${o.sw}, innerWidth ${o.iw})`;
    check(o.sw <= o.iw + 1, msg);
    await shot(`combat-${w}`);
  }
  await size(1400); await sleep(300);

  // Unlock every feature so all nav buttons render
  await ev(`(() => { const c = window.ng.getComponent(document.querySelector('app-next-goal')); c.player.player.level = Math.max(c.player.player.level, 80); c.features.unlockAll(); c.refresh && c.refresh(); })()`);
  check(await waitFor(`[...document.querySelectorAll('.left-section .nav-label')].some(e=>e.textContent.trim()==='Prestige')`, 5000), 'late nav buttons render after unlockAll');
  // Nav pages
  const pages = [['Combat', 'app-combat-page'], ['Bestiary', 'app-player-bestiary'], ['Sets & Vault', 'app-set-conversion'],
    ['Research', 'app-research-bank'], ['Journal', 'app-journal'], ['Skills', 'app-skills'], ['Smithing', 'app-smithing'], ['Relics', 'app-relic-page'], ['Prestige', 'app-prestige-page']];
  for (const [label, sel] of pages) {
    const present = await ev(`[...document.querySelectorAll('.left-section .nav-label')].some(e=>e.textContent.trim()===${JSON.stringify(label)})`);
    if (!present) {
      check(false, `nav button ${label} exists (late pages must not be skipped)`);
      continue;
    }
    await ev(`[...document.querySelectorAll('.left-section .icon-buttons')].find(b=>b.querySelector('.nav-label')?.textContent.trim()===${JSON.stringify(label)}).click()`);
    check(await waitFor(`!!document.querySelector(${JSON.stringify(sel)})`, 5000), `${label} page renders <${sel}>`);
    await sleep(500); await shot(`page-${label.toLowerCase()}`);
  }
  await ev(`[...document.querySelectorAll('.left-section .icon-buttons')][0].click()`);
  await sleep(500);

  // Persistence: let a save flush, then reload
  await sleep(2000);
  const before = await level();
  await send('Page.navigate', { url }); // full reload; game state must come from storage
  check(await waitFor(`!!document.querySelector('.save-slot') || !!document.querySelector('app-header')`, 30000), 'app reloaded');
  await sleep(1500);
  const inGame = await ev(`!!document.querySelector('app-header')`);
  if (!inGame) { await click('.save-slot .slot-main', 'slot 1'); check(await waitFor(`!!document.querySelector('app-header')`, 15000), 'loaded save from slot 1'); await sleep(1000); }
  await skipTutorials();
  const after = await level();
  check(after !== null && before !== null && after >= before, `level persisted across reload (${before} -> ${after})`);
  await shot('after-reload');

  // Back to menu: slot card shows the save and at least one fight (kills) was recorded
  check(await click('.menu-button'), 'click Menu');
  check(await waitFor(`!!document.querySelector('.save-slot .save-title')`, 10000), 'menu shows save in slot');
  const title = await slotText();
  const m = title?.match(/Level (\d+) - (\d+) kills/);
  check(!!m && Number(m[1]) >= before, `slot card shows save (${title})`);
  check(!!m && Number(m[2]) >= 1, `at least one fight completed (kills ${m?.[2]})`);
  await shot('menu-after');

  // Console problems collected for the whole run
  const bad = problems.filter((p) => !ALLOW.some((re) => re.test(p)));
  check(bad.length === 0, `no uncaught exceptions or console.error (${bad.length})`);
  for (const b of bad.slice(0, 15)) console.log('  ' + b);
}

try { await main(); } catch (e) { failures.push('crash: ' + (e?.stack ?? e)); }
finally {
  cleanup();
  if (!keepShots) { await sleep(1500); try { rmSync(join(out, 'chrome-profile'), { recursive: true, force: true }); } catch {} }
  console.log(failures.length ? `\nSMOKE FAILED (${failures.length}):\n - ` + failures.join('\n - ') : '\nSMOKE PASSED');
  process.exit(failures.length ? 1 : 0);
}
