import { test, expect } from '@playwright/test';
import { startCombat, waitForPhase } from './helpers';

// fu-63: the reward tooltip must not outlive the reward box when the next fight starts under a still pointer.
test('reward tooltip clears when the next fight starts without moving the mouse', async ({ page }) => {
  test.setTimeout(360_000); // waits on a random prize drop, then on the next fight; the 120s default is too tight
  await startCombat(page, 1);
  const box = page.locator('app-player-info-panel .item-box').first();
  // Wait for a prize on screen; a loss or an auto-handled prize shows no box, so keep fighting until one does.
  // The box can vanish between becoming visible and the hover landing (next fight auto-starts), so re-wait and
  // re-hover as one unit until the tooltip shows; each attempt is short and waits on state, not time.
  await expect(async () => {
    // A manual-decision prize halts combat (awaitingLoot) so its box never clears: settle it, and only hover once no decision
    // is pending (the fight then restarts by itself and removes the box).
    const decide = page.locator('app-player-info-panel .discard-button');
    if (await decide.isVisible()) await decide.click({ timeout: 1_000 });
    await expect(page.locator('app-player-info-panel .action-buttons')).toHaveCount(0, { timeout: 1_000 });
    await expect(box).toBeVisible({ timeout: 1_000 });
    await box.hover({ timeout: 1_000 });
    await expect(page.locator('app-player-info-panel app-tooltip')).toHaveCount(1, { timeout: 1_000 });
  }).toPass({ timeout: 150_000, intervals: [100, 250, 500] });
  // Mouse stays put; the next fight starts and removes the box.
  await expect(box).toBeHidden({ timeout: 120_000 });
  await expect(page.locator('app-player-info-panel app-tooltip')).toHaveCount(0);
  await waitForPhase(page, ['fighting', 'won', 'recovering', 'awaitingLoot']);
});
