import { test, expect } from '@playwright/test';
import { startCombat } from './helpers';

// Owner bug og_eb7d74d2 (b): the tooltip kept the old item when the hovered slot's item changed.
test('tooltip follows the item when the hovered slot changes under a still pointer', async ({ page }) => {
  await startCombat(page);
  const slot = page.locator('app-inventory app-inventory-slot').nth(6); // Main Hand
  await slot.hover();
  const tip = page.locator('app-tooltip .item-tooltip');
  await expect(tip).toBeVisible();
  // Swap the item in the hovered slot without moving the mouse.
  await page.evaluate(() => {
    const inv = (window as any).ng.getComponent(document.querySelector('app-inventory'));
    const pms = inv.playerManagementService;
    const old = pms.playerSet.slots.get('Main Hand');
    const next = Object.assign(Object.create(Object.getPrototypeOf(old)), old, { name: 'Swapped Blade Zq' });
    pms.playerSet.slots.set('Main Hand', next);
    pms.playerSet.updateObservable.next(true);
  });
  await expect(tip).toContainText('Swapped Blade Zq');
});
