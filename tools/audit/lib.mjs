// Audit harness helpers. Import from a scratch driver, e.g. tools/audit/out/<area>/drive.mjs:
//   import { openGame } from '../../lib.mjs';
//   const g = await openGame({ state: 'late', viewport: '1366x768', outDir: 'docs/audit/2026-10/shots/<area>' });
//   try { await g.goto('skills'); await g.shot('skills-late'); } finally { await g.close(); }   // ALWAYS close
// Needs a dev build in tools/audit/out/dist (see docs/audit/2026-10/README.md). Headless Chrome only, one browser per driver.
import { chromium } from '@playwright/test';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const STATES = ['fresh', 'early', 'unlocked', 'late'];
export const VIEWPORTS = { '1366x768': [1366, 768], '1920x1080': [1920, 1080], '1280x720': [1280, 720], narrow: [400, 800], '400': [400, 800] };
/** Header nav button aria-labels (e2e/helpers.ts gotoPage uses `app-header button[aria-label=...]`). */
export const NAV = {
  home: 'Combat', combat: 'Combat', journal: 'Journal', skills: 'Skills', bestiary: 'Bestiary', sets: 'Item Sets and Set Item Vault',
  research: 'Research Bank', smithing: 'Smithing', relics: 'Relics', prestige: 'Prestige',
};
// There is no Loadouts nav button: the header comment says it is merged into the Item Sets page ('sets').
/** Component selector each page renders (from tools/smoke/run.mjs), used to wait for the page. */
export const PAGE_SEL = {
  home: 'app-combat-page', combat: 'app-combat-page', journal: 'app-journal', skills: 'app-skills', bestiary: 'app-player-bestiary',
  sets: 'app-set-conversion', research: 'app-research-bank', smithing: 'app-smithing', relics: 'app-relic-page',
  prestige: 'app-prestige-page',
};
// Console noise that is not a finding (missing optional static files).
const ALLOW = [/Failed to load resource/];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const CM = `(window.ng.getComponent(document.querySelector('app-combat-page'))).combatManagerService`;
export const ROOT = `window.ng.getComponent(document.querySelector('app-root'))`;

export function readState(name) {
  const f = join(root, 'tools/audit/states', `${name}.json`);
  if (!existsSync(f)) throw new Error(`no state file ${f}; run: node tools/audit/make-states.mjs ${name}`);
  return JSON.parse(readFileSync(f, 'utf8'));
}

/**
 * Launch headless Chrome + the static server, load a preset state, and return a handle.
 * opts: state ('fresh'|'early'|'unlocked'|'late'|null = empty storage), viewport ('1366x768'|'1920x1080'|'1280x720'|'narrow'|[w,h]),
 *       dist (build folder), fast (bool, default false), skipTutorials (default: true unless state is 'fresh'),
 *       outDir (where shot() writes; default tools/audit/out/shots), enter (default true: open the game slot after loading),
 *       classIndex (fresh only: which class card, default 0).
 */
export async function openGame(opts = {}) {
  const { state = 'early', viewport = '1366x768', fast = false, enter = true } = opts;
  const outDir = resolve(opts.outDir ?? join(root, 'tools/audit/out/shots'));
  mkdirSync(outDir, { recursive: true });
  const [w, h] = Array.isArray(viewport) ? viewport : (VIEWPORTS[viewport] ?? viewport.split('x').map(Number));
  const seed = state ? readState(state).localStorage : {};
  const server = await startServer({ dir: opts.dist ? resolve(opts.dist) : join(root, 'tools/audit/out/dist') });
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch (e) { await server.close(); throw e; }
  const closeAll = async () => { try { await browser.close(); } catch {} try { await server.close(); } catch {} };
  try {
    const context = await browser.newContext({ viewport: { width: Math.max(w, 1366), height: w < 900 ? Math.max(h, 768) : h }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('EXC ' + (e.message ?? e)));
    page.on('console', (m) => { if (m.type() === 'error' && !ALLOW.some((re) => re.test(m.text()))) errors.push('ERR ' + m.text().slice(0, 300)); });
    page.on('dialog', (d) => d.accept().catch(() => {})); // Skip All may use confirm()

    // Seed localStorage once per tab (not on every reload, or a reload would undo the game's own saves).
    await context.addInitScript((s) => {
      if (sessionStorage.getItem('__auditSeeded')) return;
      sessionStorage.setItem('__auditSeeded', '1');
      localStorage.clear();
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    }, seed);

    const g = {
      page, server, errors, outDir, viewport: [w, h], state,
      /** Console errors/exceptions seen so far (allow-list: missing static files). */
      consoleErrors: () => [...errors],
      async close() { await closeAll(); },
      /** Resize the viewport ('narrow', '1920x1080', [w,h]). */
      async resize(v) { const [a, b] = Array.isArray(v) ? v : (VIEWPORTS[v] ?? v.split('x').map(Number)); await page.setViewportSize({ width: a, height: b }); await sleep(400); },
      /** Screenshot to <outDir>/<name>.png. opts: { selector } for one element, { full: true } for the whole scrolling page. */
      async shot(name, o = {}) {
        const path = join(outDir, `${name}.png`);
        if (o.selector) await page.locator(o.selector).first().screenshot({ path });
        else await page.screenshot({ path, fullPage: !!o.full });
        return path;
      },
      /** Header nav. Waits for the page component. Throws if the button is not in the header (feature locked). */
      async goto(name) {
        const label = NAV[name] ?? name;
        const btn = page.locator(`app-header button[aria-label="${label}"]`).first();
        if (!(await btn.count())) throw new Error(`nav button "${label}" not in header (locked? try the unlocked or late state)`);
        await btn.click();
        if (PAGE_SEL[name]) await page.waitForSelector(PAGE_SEL[name], { timeout: 8000 });
        await sleep(500);
      },
      /** Header nav labels currently present. */
      async navLabels() { return page.locator('app-header button[aria-label]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))); },
      /** Header "Fast (dev)" toggle: on = 5x, off = 1x. */
      async setFast(on) {
        const t = page.locator('[data-test="fast-toggle"]');
        if ((await t.count()) && (await t.isChecked()) !== on) await t.click();
      },
      /** Combat speed 1, 2 or 5 straight on the service (1000 = dev speed, used for state generation only). */
      async setSpeed(n) { await page.evaluate(n >= 1000 ? `${CM}.setSpeed(${n}, {dev: true})` : `${CM}.setSpeed(${n})`); },
      /** Skip every tutorial popup (two-step "Skip All" confirm), then turn tutorials and tips off for good. */
      async skipTutorials() {
        for (let i = 0; i < 4; i++) {
          const skip = page.getByRole('button', { name: /^\s*Skip All\s*$/ });
          if (!(await skip.first().isVisible({ timeout: 1200 }).catch(() => false))) break;
          await skip.first().click();
          await page.getByRole('button', { name: /Click again/ }).first().click().catch(() => {});
          await sleep(300);
        }
        await page.evaluate(`${ROOT}.tutorialService.skipAllTutorials()`).catch(() => {});
      },
      /** Unlock every header feature through FeatureUnlockService (as e2e does). */
      async unlockAll() {
        await page.waitForSelector('app-next-goal');
        await page.evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-next-goal')); c.features.unlockAll(); c.refresh && c.refresh(); })()`);
        await sleep(300);
      },
      /** Evaluate in the page. Dev build: window.ng.getComponent(el) reaches components and their injected services. */
      ev: (expr) => page.evaluate(expr),
      phase: () => page.evaluate(`${CM}.phase`),
      level: () => page.evaluate(`${ROOT}.playerManagerService.player.level`),
      sleep,
    };

    await page.goto(server.url);
    if (!enter) return g;
    await page.waitForSelector('.save-slot', { timeout: 30000 });
    await page.locator('.save-slot').first().locator('.slot-main').first().click();
    if (!state) await page.locator('.select-class-btn').nth(opts.classIndex ?? 0).click();
    await page.locator('app-header').waitFor({ timeout: 20000 });
    await sleep(1200);
    if (opts.skipTutorials ?? (state !== 'fresh')) await g.skipTutorials();
    await g.setFast(!!fast);
    await page.waitForSelector('app-combat-page', { timeout: 10000 });
    // Below 900 px the game shows a "needs a wider window" gate, so the slot is entered at 1366 and resized afterwards.
    if (w < 900) await g.resize([w, h]);
    return g;
  } catch (e) { await closeAll(); throw e; }
}
