import { test, expect } from '@playwright/test';

// fu-4: on a short window the class-select screen must scroll so a Choose button can be brought into view.
for (const vp of [{ width: 1366, height: 650 }, { width: 1366, height: 768 }, { width: 1920, height: 950 }]) {
  test(`class select Choose reachable by scrolling at ${vp.width}x${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator('.save-slot').first().locator('.slot-main').first().click();
    const choose = page.locator('.select-class-btn').first();
    await choose.waitFor();
    await page.mouse.move(vp.width / 2, vp.height / 2);
    await page.mouse.wheel(0, 3000);
    await expect.poll(() => choose.evaluate((e) => {
      const r = e.getBoundingClientRect();
      return r.bottom <= innerHeight && r.top >= 0;
    })).toBe(true);
    await choose.click();
    await expect(page.locator('app-header')).toBeVisible();
  });
}
