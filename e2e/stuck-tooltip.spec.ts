import { test, expect, Page } from '@playwright/test';
import { startCombat, nextFrames } from './helpers';

// Repro for the owner's "stuck item tooltip" (goal g-stuck-tooltip, board task tt-1). Written against master e29d9c5, where
// these tests are expected to FAIL for the focus paths. They stay as regression guards once tt-2..tt-5 land.
//
// Root cause under test: the reward item-box (tabindex -1) and the inventory slots open their tooltip on focusin, and a mouse
// click leaves DOM focus on them. When the window loses and regains focus, Chromium re-fires focus/focusin on the focused
// element, so the tooltip reopens with no hover and then follows the mouse.
//
// Window focus is changed for real, not with synthetic events: with a second page holding emulated focus, toggling CDP Emulation.setFocusEmulationEnabled off then on
// on the page under test makes headless Chromium itself fire window blur, window focus and focusin on the focused element (probed; page.bringToFront
// and a second page do NOT change focus in headless Chromium, so they are not used).

const TOOLTIP = 'app-tooltip .item-tooltip';
const EMPTY = { x: 1905, y: 1065 }; // bottom-right corner of the 1920x1080 viewport: no item, no tooltip owner

test.beforeEach(({}, testInfo) => {
  test.skip(
    testInfo.project.name !== '1920x1080',
    'tooltip repro runs on the 1920x1080 project only',
  );
});

/** Real window blur then refocus (see header comment). Resolves once the page has seen the refocus. */
async function blurAndRefocus(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as any;
    w.__focusLog = [];
    window.addEventListener('blur', () => w.__focusLog.push('blur'));
    window.addEventListener('focus', () => w.__focusLog.push('focus'));
  });
  // A second page that takes (emulated) focus first, then the page under test loses and regains it. Without the second page
  // the page's own off/on toggle fires no blur in headless Chromium.
  const other = await page.context().newPage();
  try {
    await other.goto('about:blank');
    await (
      await page.context().newCDPSession(other)
    ).send('Emulation.setFocusEmulationEnabled', { enabled: true });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false });
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    // The page must have really seen a window blur and focus, otherwise this test proves nothing.
    await expect
      .poll(() => page.evaluate(() => (window as any).__focusLog.join(',')), {
        timeout: 5_000,
      })
      .toBe('blur,focus');
  } finally {
    await other.close();
  }
  await nextFrames(page); // let Angular run change detection after the re-fired focusin
}

/** Make a reward on screen without fighting: halt combat in the "won" phase with a prize that differs from the equipped item. */
async function seedReward(page: Page): Promise<void> {
  await page.evaluate(() => {
    const ng = (window as any).ng;
    const cm = ng.getComponent(
      document.querySelector('app-combat-page'),
    ).combatManagerService;
    const pms = ng.getComponent(
      document.querySelector('app-inventory'),
    ).playerManagementService;
    cm.isPaused = true;
    cm.combatEnded = true;
    cm.phase = 'won';
    pms.player.currentHp = pms.player.maxHp;
    const old = pms.playerSet.slots.get('Main Hand');
    cm._rewardItem = Object.assign(
      Object.create(Object.getPrototypeOf(old)),
      old,
      { name: 'Reward Blade Zq', level: old.level + 5 },
    );
    ng.applyChanges(document.querySelector('app-root'));
  });
  await expect(
    page.locator('app-player-info-panel .item-box').first(),
  ).toBeVisible();
}

async function setPlayerHp(page: Page, hp: number | 'max'): Promise<void> {
  await page.evaluate((v) => {
    const ng = (window as any).ng;
    const pms = ng.getComponent(
      document.querySelector('app-inventory'),
    ).playerManagementService;
    pms.player.currentHp = v === 'max' ? pms.player.maxHp : v;
    ng.applyChanges(document.querySelector('app-root'));
  }, hp);
}

/** The starting character has only a Main Hand item; give the Chest a second one so there is another item to hover. */
async function seedSecondItem(page: Page): Promise<void> {
  await page.evaluate(() => {
    const pms = (window as any).ng.getComponent(
      document.querySelector('app-inventory'),
    ).playerManagementService;
    const old = pms.playerSet.slots.get('Main Hand');
    pms.playerSet.slots.set(
      'Chest',
      Object.assign(Object.create(Object.getPrototypeOf(old)), old, {
        name: 'Second Item Zq',
        slot: 'Chest',
      }),
    );
    pms.playerSet.updateObservable.next(true);
  });
  await expect(filledSlots(page)).toHaveCount(2);
}

const filledSlots = (page: Page) =>
  page.locator('app-inventory app-inventory-slot:has(img.item-picture)');

test('(a) reward item-box: no tooltip after click, pointer away, window blur and refocus', async ({
  page,
}) => {
  await startCombat(page);
  await seedReward(page);
  await seedSecondItem(page);
  const box = page.locator('app-player-info-panel .item-box').first();
  await box.click(); // the click leaves DOM focus on the box
  await expect(page.locator(TOOLTIP)).toHaveCount(1); // hovered: the tooltip is legitimately open
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expect(page.locator(TOOLTIP)).toHaveCount(0); // precondition: pointer left, tooltip closed
  await blurAndRefocus(page);
  await page.mouse.move(EMPTY.x - 3, EMPTY.y - 3);
  await expect
    .soft(
      page.locator(TOOLTIP),
      'no item tooltip with nothing hovered after window refocus',
    )
    .toHaveCount(0);
  // Hovering another item shows only that item's tooltip.
  await filledSlots(page).first().hover();
  await expect
    .soft(page.locator(TOOLTIP), 'only the hovered item shows a tooltip')
    .toHaveCount(1);
  await expect(page.locator('app-player-info-panel ' + TOOLTIP)).toHaveCount(0);
});

test('(b) inventory slot: no tooltip after click, pointer away, window blur and refocus', async ({
  page,
}) => {
  await startCombat(page);
  await seedSecondItem(page);
  const slots = filledSlots(page);
  await slots.first().click(); // leaves DOM focus on the slot
  await expect(page.locator(TOOLTIP)).toHaveCount(1);
  await page.mouse.move(EMPTY.x, EMPTY.y);
  await expect(page.locator(TOOLTIP)).toHaveCount(0);
  await blurAndRefocus(page);
  await page.mouse.move(EMPTY.x - 3, EMPTY.y - 3);
  await expect
    .soft(
      page.locator(TOOLTIP),
      'no item tooltip with nothing hovered after window refocus',
    )
    .toHaveCount(0);
  await slots.nth(1).hover();
  await expect
    .soft(page.locator(TOOLTIP), 'only the hovered item shows a tooltip')
    .toHaveCount(1);
});

test('(c) pointer leaving the window mid-hover closes the tooltip', async ({
  page,
}) => {
  await startCombat(page);
  await seedReward(page);
  // Reward box.
  await page.locator('app-player-info-panel .item-box').first().hover();
  await expect(page.locator(TOOLTIP)).toHaveCount(1);
  await page.mouse.move(-10, -10); // out of the viewport, as when the cursor leaves the browser window
  await page.evaluate(() =>
    document.dispatchEvent(new MouseEvent('mouseleave')),
  ); // Chromium also fires this on the document
  await expect(page.locator(TOOLTIP)).toHaveCount(0);
  // Inventory slot.
  await filledSlots(page).first().hover();
  await expect(page.locator(TOOLTIP)).toHaveCount(1);
  await page.mouse.move(-10, -10);
  await page.evaluate(() =>
    document.dispatchEvent(new MouseEvent('mouseleave')),
  );
  await expect(page.locator(TOOLTIP)).toHaveCount(0);
});

test('(d) reward box removed under a still pointer (player HP path) leaves no tooltip', async ({
  page,
}) => {
  await startCombat(page);
  await seedReward(page);
  const box = page.locator('app-player-info-panel .item-box').first();
  await box.hover();
  await expect(page.locator(TOOLTIP)).toHaveCount(1);
  await setPlayerHp(page, 0); // comparison hides: the box leaves the DOM under the still pointer, no mouseleave fires
  await expect(box).toBeHidden();
  await expect(page.locator(TOOLTIP)).toHaveCount(0);
  await page.mouse.move(EMPTY.x, EMPTY.y); // pointer goes elsewhere while the box is gone
  await setPlayerHp(page, 'max'); // comparison returns; nothing is hovered
  await expect(box).toBeVisible();
  await expect(
    page.locator(TOOLTIP),
    'no tooltip reappears for a box nobody hovers',
  ).toHaveCount(0);
});
