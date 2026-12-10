import { test, expect } from '@playwright/test';
import { newGame } from './helpers';

// Audit #51 / fu-173: on a clean save, after closing Combat Basics the "You Got an Item!" step must show.
test('You Got an Item tutorial shows after the first prize on a clean save', async ({ page }) => {
  test.setTimeout(180_000);
  await newGame(page);
  const tip = page.locator('.tutorial-tooltip');
  const first = tip.getByText('Welcome to Combat!');
  await expect(first).toBeVisible({ timeout: 60_000 });
  // Close Combat Basics (Next through its steps until the item step or nothing is left).
  const item = tip.getByText('You Got an Item!');
  for (let i = 0; i < 6 && !(await item.isVisible()); i++) {
    const next = page.getByRole('button', { name: /^\s*(Next|Got it!?|Finish|Done)\s*$/i }).first();
    if (await next.isVisible().catch(() => false)) await next.click();
    await page.waitForTimeout(1000);
  }
  await expect(item).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: `docs/audit/2026-12/shots/fu-173-first-item-${page.viewportSize()?.width}.png` });
});
