import { test, expect } from '@playwright/test';
import { startCombat, waitForPhase, unlockAllFeatures, skipTutorials, disableTutorials } from './helpers';

// Flow specs (TEST-8): behaviour, not layout.
const PAGES: [string, string][] = [
  ['Journal', 'app-journal'], ['Skills', 'app-skills'], ['Bestiary', 'app-player-bestiary'],
  ['Item Sets and Set Item Vault', 'app-set-conversion'], ['Research Bank', 'app-research-bank'],
  ['Smithing', 'app-smithing'], ['Relics', 'app-relic-page'], ['Prestige', 'app-prestige-page'],
];

test('idle loop: fights finish and the player levels up unattended', async ({ page }) => {
  await startCombat(page, 5);
  const level = () => page.evaluate(`(window.ng.getComponent(document.querySelector('app-next-goal'))).player.player.level`) as Promise<number>;
  const l0 = await level();
  await expect.poll(level, { timeout: 90_000 }).toBeGreaterThan(l0);
  await waitForPhase(page, ['won', 'recovering', 'awaitingLoot', 'fighting']);
});

test('every header page opens and renders its component', async ({ page }) => {
  await startCombat(page, 1);
  await page.evaluate(`(() => { const c = window.ng.getComponent(document.querySelector('app-next-goal')); c.player.player.level = 80; })()`);
  await unlockAllFeatures(page);
  for (const [label, sel] of PAGES) {
    await page.locator(`app-header button[aria-label="${label}"]`).first().click();
    await expect(page.locator(sel).first(), `${label} page`).toBeVisible();
  }
  await page.locator('app-header button[aria-label="Combat"]').first().click();
  await expect(page.locator('app-combat-page')).toBeVisible();
});

test('save persists across reload and shows on the menu', async ({ page }) => {
  await startCombat(page, 5);
  await expect.poll(() => page.evaluate(`(window.ng.getComponent(document.querySelector('app-next-goal'))).player.player.level`), { timeout: 90_000 }).toBeGreaterThan(1);
  await page.locator('.menu-button').click();
  const title = page.locator('.save-slot .save-title').first();
  await expect(title).toHaveText(/Level \d+ - \d+ kills/);
  await page.reload();
  await page.locator('.save-slot').first().locator('.slot-main').first().click();
  await expect(page.locator('app-header')).toBeVisible();
  await skipTutorials(page);
  await disableTutorials(page);
  await expect(page.locator('app-combat-page')).toBeVisible();
});
