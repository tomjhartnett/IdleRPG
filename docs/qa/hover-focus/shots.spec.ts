import { test, expect, Page } from '@playwright/test';
import { startCombat } from './helpers';

// Shot script for docs/qa/hover-focus and docs/qa/hover-swap. Copy into e2e/ to run (it imports ./helpers), with
//   SHOT_DIR=<dir> SHOT_TAG=before|after E2E_PORT=4516 npx playwright test -c e2e/playwright.config.ts zz-shots --project=1920x1080 --retries=0
// Setup helpers are condensed from hover-sweep.spec.ts.
const OUT = process.env.SHOT_DIR!;
const TAG = process.env.SHOT_TAG!;
const EMPTY = { x: 1905, y: 1065 };
const PMS = `window.ng.getComponent(document.querySelector('app-inventory')).playerManagementService`;
const CMS = `window.ng.getComponent(document.querySelector('app-combat-page')).combatManagerService`;
const chest = (page: Page) => page.locator('app-inventory app-inventory-slot').nth(4);

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== '1920x1080', '1920x1080 only');
});

async function seedChest(page: Page): Promise<void> {
  await page.evaluate(([pmsExpr]) => {
    const pms = eval(pmsExpr as string);
    const old = pms.playerSet.slots.get('Main Hand');
    pms.playerSet.slots.set('Chest', Object.assign(Object.create(Object.getPrototypeOf(old)), old, { name: 'Sweep Chest Zq', slot: 'Chest' }));
    pms.playerSet.updateObservable.next(true);
  }, [PMS]);
  await page.waitForTimeout(200);
}

const tipCount = (page: Page) => page.locator('app-tooltip .item-tooltip:visible').count();

async function blurAndRefocus(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as any;
    w.__focusLog = [];
    window.addEventListener('blur', () => w.__focusLog.push('blur'));
    window.addEventListener('focus', () => w.__focusLog.push('focus'));
  });
  const other = await page.context().newPage();
  try {
    await other.goto('about:blank');
    await (await page.context().newCDPSession(other)).send('Emulation.setFocusEmulationEnabled', { enabled: true });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false });
    await expect.poll(() => page.evaluate(() => (window as any).__focusLog.join(',')), { timeout: 5_000 }).toBe('blur');
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await expect.poll(() => page.evaluate(() => (window as any).__focusLog.join(',')), { timeout: 5_000 }).toBe('blur,focus');
  } finally {
    await other.close();
  }
  await page.waitForTimeout(300);
}

test('shot focus: click, key press, pointer away, blur and refocus, pointer moved', async ({ page }) => {
  await startCombat(page);
  await page.evaluate(`(${CMS}).stopLoop()`);
  await seedChest(page);
  await chest(page).click();
  await page.keyboard.press('z');
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await blurAndRefocus(page);
  await page.mouse.move(EMPTY.x - 400, EMPTY.y - 300, { steps: 5 });
  await page.waitForTimeout(500);
  console.log(`SHOT ${TAG} focus: visible item tooltips = ${await tipCount(page)}`);
  await page.screenshot({ path: `${OUT}/${TAG}-focus-stuck-slot.png` });
});

test('shot swap: hovered slot emptied under the pointer', async ({ page }) => {
  await startCombat(page);
  await page.evaluate(`(${CMS}).stopLoop()`);
  await seedChest(page);
  await expect(async () => {
    await page.mouse.move(EMPTY.x, EMPTY.y);
    await chest(page).hover();
    await page.waitForTimeout(300);
    expect(await tipCount(page)).toBe(1);
  }).toPass({ timeout: 15_000 });
  await page.evaluate(`(() => { const p = ${PMS}; p.playerSet.slots.delete('Chest'); p.playerSet.updateObservable.next(true); })()`);
  await page.waitForTimeout(600);
  console.log(`SHOT ${TAG} swap: visible item tooltips = ${await tipCount(page)}`);
  await page.screenshot({ path: `${OUT}/${TAG}-swap-slot-emptied.png` });
});
