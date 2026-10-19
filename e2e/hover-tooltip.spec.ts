import { test, expect } from '@playwright/test';
import { startCombat, waitForPhase } from './helpers';

// fu-63: the reward tooltip must not outlive the reward box when the next fight starts under a still pointer.
test('reward tooltip clears when the next fight starts without moving the mouse', async ({ page }) => {
  await startCombat(page, 1);
  const box = page.locator('app-player-info-panel .item-box').first();
  // Wait for a prize on screen; a loss or an auto-handled prize shows no box, so keep fighting until one does.
  await expect(box).toBeVisible({ timeout: 120_000 });
  await box.hover({ timeout: 5_000 });
  await expect(page.locator('app-player-info-panel app-tooltip')).toHaveCount(1);
  // Mouse stays put; the next fight starts and removes the box.
  await expect(box).toBeHidden({ timeout: 120_000 });
  await expect(page.locator('app-player-info-panel app-tooltip')).toHaveCount(0);
  await waitForPhase(page, ['fighting', 'won', 'recovering', 'awaitingLoot']);
});
