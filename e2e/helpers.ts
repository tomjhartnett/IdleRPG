import { Page, expect } from '@playwright/test';

/** Region selectors shared by master (old) and the overhaul. */
export const REGIONS: Record<string, string> = {
  header: '.header-container',
  stats: 'app-player-stats',
  inventory: 'app-inventory',
  prize: '.left-panel',
  combatArea: '.combat-display-container',
  playerPortrait: '.player-section .portrait',
  monsterPortrait: '.monster-section .portrait',
  combatLog: '.combat-log, .attack-section',
  encounter: 'app-encounter-panel',
  lootFeed: 'app-loot-feed',
  nextGoal: 'app-next-goal',
};

/** Start a new game in slot 1 (works on the overhaul menu). */
export async function newGame(page: Page, classIndex = 0): Promise<void> {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('.save-slot').first().locator('.slot-main').first().click();
  await page.locator('.select-class-btn').nth(classIndex).click();
  await page.locator('app-header').waitFor();
}

/** Wait for n animation frames (default 4): lets frame-paced change detection (renderSoon) and layout land, instead of a fixed sleep. */
export async function nextFrames(page: Page, n = 4): Promise<void> {
  await page.evaluate((k) => new Promise<void>((res) => {
    const step = (left: number) => (left <= 0 ? res() : requestAnimationFrame(() => step(left - 1)));
    step(k);
  }), n);
}

/** Skip every tutorial (two-step confirm). Safe if no tutorial is showing. */
export async function skipTutorials(page: Page): Promise<void> {
  for (let i = 0; i < 4; i++) {
    const skip = page.getByRole('button', { name: /^\s*Skip All\s*$/ });
    if (!(await skip.first().isVisible({ timeout: 1500 }).catch(() => false))) break;
    await skip.first().click();
    await page.getByRole('button', { name: /Click again/ }).first().click();
    await nextFrames(page);
  }
}

const CM = `(window.ng.getComponent(document.querySelector('app-combat-page'))).combatManagerService`;

export async function setSpeed(page: Page, n: number): Promise<void> {
  await page.evaluate(`${CM}.setSpeed(${n})`);
}

export async function phase(page: Page): Promise<string> {
  return page.evaluate(`${CM}.phase`) as Promise<string>;
}

export async function waitForPhase(page: Page, wanted: string | string[], timeoutMs = 60_000): Promise<string> {
  const list = Array.isArray(wanted) ? wanted : [wanted];
  let last = '';
  await expect.poll(async () => list.includes((last = await phase(page))), { timeout: timeoutMs, message: `phase never reached ${list.join('/')}` }).toBe(true);
  return last;
}

/** New game, tutorials skipped, on the combat page. */
export async function startCombat(page: Page, speed = 5): Promise<void> {
  await newGame(page);
  await skipTutorials(page);
  await disableTutorials(page);
  await page.waitForSelector('app-combat-page');
  await setSpeed(page, speed);
  await expect.poll(() => phase(page)).not.toBe('');
  await nextFrames(page);
}

export async function gotoPage(page: Page, label: string): Promise<void> {
  await page.locator(`app-header button[aria-label="${label}"]`).first().click();
  await nextFrames(page);
}

export interface Rect { x: number; y: number; w: number; h: number }

/** First rect for each region (null when absent or zero-sized). */
export async function regionRects(page: Page): Promise<Record<string, Rect | null>> {
  return page.evaluate((regions) => {
    const out: Record<string, any> = {};
    for (const [k, sel] of Object.entries(regions)) {
      const el = document.querySelector(sel as string) as HTMLElement | null;
      if (!el) { out[k] = null; continue; }
      const r = el.getBoundingClientRect();
      out[k] = r.width === 0 && r.height === 0 ? null : { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    }
    return out;
  }, REGIONS);
}

/** Turn the header "Fast (dev)" toggle on/off (on = 5x, off = 1x). */
export async function setFast(page: Page, on: boolean): Promise<void> {
  const t = page.locator('[data-test="fast-toggle"]');
  if ((await t.isChecked()) !== on) await t.click();
}

/** Turn all tutorials off for good (TutorialService.skipAllTutorials: skips all, showTips=false), so none pop up later (e.g. risk-speed at level 3). */
export async function disableTutorials(page: Page): Promise<void> {
  await page.evaluate(`(window.ng.getComponent(document.querySelector('app-root'))).tutorialService.skipAllTutorials()`);
}

/** Unlock every header feature (FeatureUnlockService.unlockAll via app-next-goal's injected service), then let the header render. */
export async function unlockAllFeatures(page: Page): Promise<void> {
  await page.waitForSelector('app-next-goal');
  await page.evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-next-goal')); c.features.unlockAll(); c.refresh && c.refresh(); })()`);
  await nextFrames(page);
}
