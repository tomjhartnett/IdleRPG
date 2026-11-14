// Run from the repo root with ng serve on 4512: node docs/qa/char-select/check.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const base = 'http://127.0.0.1:4512';
const sizes = [[390,844],[1280,720],[1366,650],[1366,768],[1920,1080],[2560,1440]];
const out = []; const dir = 'docs/qa/char-select/shots';
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const [w,h] of sizes) {
  for (let ci = 0; ci < 8; ci++) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', m => { if (m.type()==='error') errs.push(m.text().slice(0,150)); });
    page.on('pageerror', e => errs.push('pageerror '+e.message.slice(0,150)));
    await page.addInitScript(() => { window.__lt = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt = Math.max(window.__lt, e.duration); }).observe({ entryTypes: ['longtask'] }); } catch {} });
    await page.goto(base); await page.evaluate(() => localStorage.clear()); await page.reload();
    if (w < 900) {
      await page.waitForTimeout(2000);
      await page.screenshot({ path: `${dir}/select-${w}x${h}.png` });
      const msg = await page.evaluate(() => document.body.innerText.slice(0, 80));
      out.push({ size: `${w}x${h}`, cls: 'n/a', of: 0, reach: false, res: 'UNSUPPORTED-BY-DESIGN: ' + msg.replace(/\n/g, ' '), lt: 0, errs });
      console.log(JSON.stringify(out.at(-1)));
      await ctx.close(); break;
    }
    await page.locator('.save-slot').first().locator('.slot-main').first().click();
    const btns = page.locator('.select-class-btn'); await btns.first().waitFor();
    const n = await btns.count();
    if (ci >= n) { await ctx.close(); break; }
    const b = btns.nth(ci);
    let res = 'PASS', reach = false;
    try {
      await b.scrollIntoViewIfNeeded();
      reach = await b.evaluate(e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight+1 && r.top >= -1 && r.right <= innerWidth+1; });
      if (ci === 0) await page.screenshot({ path: `${dir}/select-${w}x${h}.png` });
      await b.click({ timeout: 5000 });
      await page.locator('app-header').waitFor({ timeout: 15000 });
      await page.waitForSelector('app-combat-page', { timeout: 15000 });
      await page.waitForTimeout(3000);
      if (ci === 0) await page.screenshot({ path: `${dir}/combat-${w}x${h}.png` });
    } catch (e) { res = 'FAIL '+e.message.split('\n')[0]; }
    const lt = await page.evaluate(() => window.__lt).catch(() => -1);
    if (lt > 1000) res = 'FAIL longtask';
    out.push({ size: `${w}x${h}`, cls: ci, of: n, reach, res, lt: Math.round(lt), errs });
    console.log(JSON.stringify(out.at(-1)));
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync('docs/qa/char-select/results.json', JSON.stringify(out, null, 1));
