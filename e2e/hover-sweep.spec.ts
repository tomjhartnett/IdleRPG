import { test, expect, Page } from '@playwright/test';
import { startCombat, setFast, nextFrames } from './helpers';

// hv-1 (goal g-hover-focus, owner bug og_4d645320): hover sweep over every item-tooltip owner and every path that could
// leave an item tooltip on screen with nothing hovered. Each path is its own test so failures list one by one.
// Rule asserted everywhere: with nothing hovered no item tooltip is visible; with an item hovered only that item's
// tooltip is visible. Written against master 5c80a8c with no app fix: the failing tests ARE the repro.
//
// Owners: global item tooltip (app.component.html <app-tooltip *ngIf="showTooltip">, set by inventory setHoverItem /
// refreshHover), reward-box local tooltip (player-info-panel hoveredItem). set-conversion uses CSS :hover only (cannot
// stick); the skills page sets showSkillTooltip, which nothing renders; skill-bar shows a skill tip, not an item tooltip.

const EMPTY = { x: 1905, y: 1065 }; // bottom-right corner of 1920x1080: no item, no tooltip owner

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== '1920x1080', 'hover sweep runs on the 1920x1080 project only');
});

/** Titles of every item tooltip that is visible on screen right now (global and local owners). */
async function visibleTips(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('app-tooltip .item-tooltip'))
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden]');
      })
      .map((el) => {
        const owner = el.closest('app-player-info-panel') ? 'reward:' : el.closest('app-set-conversion') ? 'set:' : 'global:';
        return owner + ((el.querySelector('.tooltip-title-row') as HTMLElement)?.innerText ?? '').trim();
      }),
  );
}

async function expectNoTips(page: Page, why: string, soft = false): Promise<void> {
  await nextFrames(page, 8); // let the frame-paced change detection (fu-68 renderSoon) land
  const e = soft ? expect.configure({ soft: true }) : expect;
  await e.poll(() => visibleTips(page), { message: why, timeout: 1_500 }).toEqual([]);
}

/** Where DOM focus sits and whether it matches :focus-visible (put in failure messages to show the cause). */
async function focusInfo(page: Page): Promise<string> {
  return page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    return `activeElement=${a ? a.tagName.toLowerCase() + '.' + a.className : 'none'} focusVisible=${!!a && a.matches(':focus-visible')}`;
  });
}

/** Hover until the slot's tooltip shows: game events left over from setup (level-up / achievement popovers fire a
 *  document 'toggle', which app.component clears tooltips on) can drop the first hover; that is not the stuck bug. */
async function hoverUntilTip(page: Page, name: string): Promise<void> {
  await expect(async () => {
    await page.mouse.move(EMPTY.x, EMPTY.y);
    await slotEl(page, name).hover();
    await expectOnlyTip(page, 'Sweep ' + name.replace(' ', ''), 'hovered');
  }).toPass({ timeout: 15_000 });
}

async function expectOnlyTip(page: Page, name: string, why: string): Promise<void> {
  await nextFrames(page, 8);
  await expect
    .poll(async () => { const t = await visibleTips(page); return t.length === 1 && t[0].includes(name) ? 'ok' : t.join(' | ') || '(none)'; }, { message: why, timeout: 1_500 })
    .toBe('ok');
}

/** Real window blur then refocus (same method as stuck-tooltip.spec.ts, probed there: CDP focus emulation off/on with a second page). */
async function blurAndRefocus(page: Page, whileBlurred?: () => Promise<void>): Promise<void> {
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
    if (whileBlurred) await whileBlurred();
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await expect.poll(() => page.evaluate(() => (window as any).__focusLog.join(',')), { timeout: 5_000 }).toBe('blur,focus');
  } finally {
    await other.close();
  }
  await nextFrames(page, 8);
}

const PMS = `window.ng.getComponent(document.querySelector('app-inventory')).playerManagementService`;
const CMS = `window.ng.getComponent(document.querySelector('app-combat-page')).combatManagerService`;

/** Put clones of the Main Hand item, with unique names, into the given slots; the inventory re-renders and refreshes the hover. */
async function seedItems(page: Page, slots: string[]): Promise<void> {
  await page.evaluate(([pmsExpr, list]) => {
    const pms = eval(pmsExpr as string);
    const old = pms.playerSet.slots.get('Main Hand');
    for (const s of list as string[]) {
      pms.playerSet.slots.set(s, Object.assign(Object.create(Object.getPrototypeOf(old)), old, { name: 'Sweep ' + s.replace(' ', '') + ' Zq', slot: s }));
    }
    pms.playerSet.updateObservable.next(true);
  }, [PMS, slots] as const);
  await nextFrames(page, 8);
}

const slotEl = (page: Page, name: string) => page.locator('app-inventory app-inventory-slot').nth(SLOT_INDEX[name]);
// Inventory order: leftSlots then rightSlots (inventory.component.ts); Main Hand is index 6 (inventory-tooltip.spec.ts).
const SLOT_INDEX: Record<string, number> = { Head: 0, Neck: 1, Shoulders: 2, Back: 3, Chest: 4, Wrists: 5, 'Main Hand': 6 };

/** Halt combat in the won phase with a prize that differs from the equipped Main Hand (as stuck-tooltip.spec.ts seedReward). */
async function seedReward(page: Page): Promise<void> {
  await page.evaluate(([cmExpr, pmsExpr]) => {
    const cm = eval(cmExpr as string);
    const pms = eval(pmsExpr as string);
    cm.stopLoop && cm.stopLoop();
    cm.isPaused = true;
    cm.combatEnded = true;
    cm.phase = 'won';
    pms.player.currentHp = pms.player.maxHp;
    const old = pms.playerSet.slots.get('Main Hand');
    cm._rewardItem = Object.assign(Object.create(Object.getPrototypeOf(old)), old, { name: 'Reward Blade Zq', level: old.level + 5 });
    (window as any).ng.applyChanges(document.querySelector('app-root'));
  }, [CMS, PMS]);
  await expect(page.locator('app-player-info-panel .item-box').first()).toBeVisible();
}

async function pauseLoop(page: Page): Promise<void> {
  await page.evaluate(`(${CMS}).stopLoop()`);
}

test('01 inventory: click, pointer away, window blur and refocus', async ({ page }) => {
  await startCombat(page);
  await pauseLoop(page);
  await seedItems(page, ['Chest']);
  await hoverUntilTip(page, 'Chest');
  await slotEl(page, 'Chest').click();
  await expectOnlyTip(page, 'Sweep Chest', 'hovered slot shows its tooltip');
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'pointer left');
  await blurAndRefocus(page);
  await page.mouse.move(EMPTY.x - 3, EMPTY.y - 3);
  await expectNoTips(page, 'no item tooltip after refocus with nothing hovered');
});

test('02 inventory: click, a key press (game hotkey), pointer away, window blur and refocus', async ({ page }) => {
  await startCombat(page);
  await pauseLoop(page);
  await seedItems(page, ['Chest']);
  await slotEl(page, 'Chest').click();
  await page.keyboard.press('z'); // any non-modifier key while the clicked slot keeps DOM focus makes it :focus-visible
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'pointer left');
  await blurAndRefocus(page);
  await page.mouse.move(EMPTY.x - 3, EMPTY.y - 3);
  await expectNoTips(page, 'no item tooltip after refocus with nothing hovered; ' + (await focusInfo(page)), true);
  await page.mouse.move(EMPTY.x - 400, EMPTY.y - 300, { steps: 5 });
  await expectNoTips(page, 'and it does not follow the mouse');
});

test('03 inventory: click, alt-tab keystroke (Alt down), window blur and refocus', async ({ page }) => {
  await startCombat(page);
  await pauseLoop(page);
  await seedItems(page, ['Chest']);
  await slotEl(page, 'Chest').click();
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'pointer left');
  await page.keyboard.down('Alt'); // the page sees Alt keydown before the OS switches windows
  await blurAndRefocus(page);
  await page.keyboard.up('Alt');
  await page.mouse.move(EMPTY.x - 3, EMPTY.y - 3);
  await expectNoTips(page, 'no item tooltip after alt-tab and back with nothing hovered');
});

test('04 reward box: click, a key press, pointer away, blur and refocus; then hovering other items does not clear it', async ({ page }) => {
  await startCombat(page);
  await seedReward(page);
  await seedItems(page, ['Chest']);
  await page.locator('app-player-info-panel .item-box').first().click();
  await page.keyboard.press('z');
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'pointer left');
  await blurAndRefocus(page);
  await page.mouse.move(EMPTY.x - 3, EMPTY.y - 3);
  await expectNoTips(page, 'no reward tooltip after refocus with nothing hovered; ' + (await focusInfo(page)), true);
  await slotEl(page, 'Chest').hover();
  await nextFrames(page, 8);
  expect.soft(await visibleTips(page), 'only the hovered inventory item shows a tooltip').toEqual(['global:Sweep Chest Zq']);
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'still none after hovering another item and leaving it');
});

test('05 reward box: click, alt-tab keystroke, blur and refocus', async ({ page }) => {
  await startCombat(page);
  await seedReward(page);
  await page.locator('app-player-info-panel .item-box').first().click();
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'pointer left');
  await page.keyboard.down('Alt');
  await blurAndRefocus(page);
  await page.keyboard.up('Alt');
  await page.mouse.move(EMPTY.x - 3, EMPTY.y - 3);
  await expectNoTips(page, 'no reward tooltip after alt-tab and back with nothing hovered');
});

test('06 inventory: pointer stays on the item across alt-tab, item updates while away, then pointer leaves', async ({ page }) => {
  await startCombat(page);
  await pauseLoop(page);
  await seedItems(page, ['Chest', 'Head']);
  await hoverUntilTip(page, 'Chest');
  await blurAndRefocus(page, async () => {
    await expectNoTips(page, 'window blur hides the tooltip');
    await seedItems(page, ['Chest']); // an inventory update while the window is in the background
  });
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'pointer left after refocus');
  await seedItems(page, ['Head']); // a later inventory update must not bring back a tooltip for a slot nobody hovers
  await expectNoTips(page, 'no tooltip after a later inventory update');
});

test('07 inventory: pointer moved onto the tooltip itself', async ({ page }) => {
  await startCombat(page);
  await pauseLoop(page);
  await seedItems(page, ['Chest']);
  await hoverUntilTip(page, 'Chest');
  const box = await page.locator('app-tooltip .item-tooltip').first().boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + 5, box!.y + 5, { steps: 1 }); // jump onto where the tooltip was drawn
  const under = await page.evaluate(([x, y]) => !!(document.elementFromPoint(x, y)?.closest('app-inventory-slot') as HTMLElement | null)?.querySelector('img.item-picture'), [box!.x + 5, box!.y + 5]);
  if (under) expect((await visibleTips(page)).length, 'pointer on another item: at most its tooltip').toBeLessThanOrEqual(1);
  else await expectNoTips(page, 'pointer on the old tooltip area (not an item): no tooltip');
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'pointer left');
});

test('08 inventory: fast moves across several items', async ({ page }) => {
  await startCombat(page);
  await pauseLoop(page);
  const names = ['Head', 'Neck', 'Shoulders', 'Back', 'Chest', 'Wrists'];
  await seedItems(page, names);
  const centers = [];
  for (const n of names) { const b = (await slotEl(page, n).boundingBox())!; centers.push({ n, x: b.x + b.width / 2, y: b.y + b.height / 2 }); }
  for (let round = 0; round < 3; round++) {
    for (const c of centers) await page.mouse.move(c.x, c.y, { steps: 1 });
    for (const c of [...centers].reverse()) await page.mouse.move(c.x, c.y, { steps: 2 });
  }
  await expectOnlyTip(page, 'Sweep Head', 'only the last hovered item shows a tooltip');
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 1 });
  await expectNoTips(page, 'pointer left after fast moves');
});

test('09 inventory: hovered slot emptied, then refilled after the pointer left (auto-equip / drop)', async ({ page }) => {
  await startCombat(page);
  await pauseLoop(page);
  await seedItems(page, ['Chest']);
  await hoverUntilTip(page, 'Chest');
  await page.evaluate(`(() => { const p = ${PMS}; p.playerSet.slots.delete('Chest'); p.playerSet.updateObservable.next(true); })()`);
  await expectNoTips(page, 'emptied slot under the pointer: no tooltip');
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await seedItems(page, ['Chest']);
  await expectNoTips(page, 'refilled slot nobody hovers: no tooltip');
});

test('10 reward box removed by the next fight under a still pointer, then pointer to inventory and away', async ({ page }) => {
  await startCombat(page);
  await seedReward(page);
  await seedItems(page, ['Chest']);
  await page.locator('app-player-info-panel .item-box').first().hover();
  await expectOnlyTip(page, 'Reward Blade', 'hovered reward');
  await page.evaluate(`(() => { const c = ${CMS}; c.phase = 'fighting'; c.combatEnded = false; c.isPaused = false; window.ng.applyChanges(document.querySelector('app-root')); })()`);
  await expectNoTips(page, 'fight started: reward box gone, no tooltip');
  await page.evaluate(`(() => { const c = ${CMS}; c.phase = 'won'; c.combatEnded = true; c.isPaused = true; window.ng.applyChanges(document.querySelector('app-root')); })()`);
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'same prize back, pointer away: no tooltip');
});

test('11 game view destroyed under a hovered inventory slot (return to menu, then back in)', async ({ page }) => {
  await startCombat(page);
  await pauseLoop(page);
  await seedItems(page, ['Chest']);
  await hoverUntilTip(page, 'Chest');
  await page.evaluate(`window.ng.getComponent(document.querySelector('app-root')).returnToMenu()`);
  await page.locator('.save-slot').first().waitFor();
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await page.locator('.save-slot').first().locator('.slot-main').first().click();
  if (await page.locator('.select-class-btn').first().isVisible({ timeout: 1_500 }).catch(() => false)) await page.locator('.select-class-btn').first().click();
  await page.locator('app-header').waitFor();
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'back in game with nothing hovered: no tooltip from the destroyed inventory');
});

test('12 combat page destroyed under a hovered reward box (route change and back)', async ({ page }) => {
  await startCombat(page);
  await seedReward(page);
  await page.locator('app-player-info-panel .item-box').first().hover();
  await expectOnlyTip(page, 'Reward Blade', 'hovered reward');
  await page.evaluate(`window.ng.getComponent(document.querySelector('app-root')).changePage('sets')`); // 'skills' is locked on a new game and falls back to home, so the combat page never detaches
  await page.waitForSelector('app-combat-page', { state: 'detached' });
  await page.evaluate(`window.ng.getComponent(document.querySelector('app-root')).changePage('home')`);
  await page.waitForSelector('app-combat-page');
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'after the route change and back, nothing hovered: no tooltip');
});

test('13 layout breakpoint while hovering an inventory slot', async ({ page }) => {
  await startCombat(page);
  await pauseLoop(page);
  await seedItems(page, ['Chest']);
  await hoverUntilTip(page, 'Chest');
  const b = (await slotEl(page, 'Chest').boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await expectOnlyTip(page, 'Sweep Chest', 'hovered');
  await page.setViewportSize({ width: 900, height: 700 });
  await page.mouse.move(b.x + b.width / 2 + 1, b.y + b.height / 2 + 1);
  const under = await page.evaluate(([x, y]) => (document.elementFromPoint(x, y)?.closest('app-inventory-slot') as HTMLElement | null)?.querySelector('img.item-picture') ? 'item' : 'none', [b.x + b.width / 2 + 1, b.y + b.height / 2 + 1]);
  if (under === 'none') await expectNoTips(page, 'layout moved the slot away from the pointer: no tooltip');
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expectNoTips(page, 'pointer left');
});

test('14 Fast 5x with the loop running: hover sweep across inventory and reward box during fights', async ({ page }) => {
  test.setTimeout(150_000);
  await startCombat(page, 5);
  await setFast(page, true).catch(() => undefined);
  await seedItems(page, ['Head', 'Chest', 'Neck']);
  const bad: string[] = [];
  const end = Date.now() + 40_000;
  let i = 0;
  while (Date.now() < end) {
    i++;
    const box = page.locator('app-player-info-panel .item-box').first();
    if (i % 2 === 0 && (await box.isVisible())) {
      await box.hover({ timeout: 1_000 }).catch(() => undefined);
      await nextFrames(page, 24 + (i % 5) * 18); // stay put while the next fight may start under the pointer
    } else {
      await slotEl(page, ['Head', 'Chest', 'Neck'][i % 3]).hover({ timeout: 1_000 }).catch(() => undefined);
      await nextFrames(page, 8);
      const t = await visibleTips(page);
      if (t.length > 1) bad.push(`#${i} hovering a slot shows ${t.length} tooltips: ${t.join(' | ')}`);
    }
    await page.mouse.move(EMPTY.x - (i % 7), EMPTY.y - (i % 5));
    await nextFrames(page, 8);
    const t = await visibleTips(page);
    if (t.length) bad.push(`#${i} nothing hovered but visible: ${t.join(' | ')}`);
  }
  expect(bad, 'no item tooltip with nothing hovered, only one while hovering').toEqual([]);
});
