// Usage: serve master (slot-7) first:  npx ng serve --port 4501
// then:  node e2e/capture-baseline.mjs   (BASE_URL overrides the address)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'baseline');
fs.mkdirSync(dir, { recursive: true });
const base = process.env.BASE_URL || 'http://localhost:4501';
const REGIONS = {
  header: '.header-container', stats: 'app-player-stats', inventory: 'app-inventory',
  prize: '.left-panel', combatArea: '.combat-display-container',
  playerPortrait: '.player-section img', monsterPortrait: '.monster-section img',
  combatLog: '.attack-section', nextGoal: 'app-next-goal',
};
const VIEWPORTS = { '1920x1080': [1920, 1080], '1366x768': [1366, 768], '1280x720': [1280, 720] };
const json = {};
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const [name, [width, height]] of Object.entries(VIEWPORTS)) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  await page.goto(base + '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('.save-slot').first().click();
  await page.locator('.select-class-btn').first().click();
  await page.locator('app-header').waitFor();
  for (let i = 0; i < 4; i++) {
    const skip = page.getByRole('button', { name: /^\s*Skip All\s*$/ });
    if (!(await skip.first().isVisible({ timeout: 1500 }).catch(() => false))) break;
    await skip.first().click();
    await page.getByRole('button', { name: /Click again/ }).first().click();
    await page.waitForTimeout(300);
  }
  await page.waitForSelector('app-combat-page');
  const rects = () => page.evaluate((regions) => {
    const o = {};
    for (const [k, sel] of Object.entries(regions)) {
      const el = document.querySelector(sel);
      if (!el) { o[k] = null; continue; }
      const r = el.getBoundingClientRect();
      o[k] = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    }
    return o;
  }, REGIONS);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(dir, `master-${name}-incombat.png`) });
  json[name] = { viewport: { width, height }, rects: await rects() };
  // Out of combat: master shows the reward / retry in the left panel after a kill.
  await page.waitForFunction(() => !!document.querySelector('.left-panel button'), null, { timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(dir, `master-${name}-outofcombat.png`) });
  json[name].rectsOutOfCombat = await rects();
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(dir, 'master-rects.json'), JSON.stringify(json, null, 1));
console.log('baseline written to', dir);
