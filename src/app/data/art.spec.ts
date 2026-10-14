import { ITEM_ICON_POOLS, RELIC_ICONS, assetUrl, relicIconPath } from './art';

describe('art map', () => {
  it('has pools for every slot and weapon type', () => {
    for (const t of ['Sword', 'Dagger', 'Offhand Dagger', 'Mace', 'Shield', 'Head', 'Shoulders', 'Chest', 'Wrists', 'Hands', 'Waist', 'Legs', 'Feet', 'Neck', 'Finger', 'Trinket', 'Back']) {
      expect(ITEM_ICON_POOLS[t]?.length).toBeGreaterThan(0);
    }
  });
  it('resolves new and legacy paths', () => {
    expect(assetUrl('gen/items/armor/arm_hood.webp')).toBe('/assets/gen/items/armor/arm_hood.webp');
    expect(assetUrl('Sword_1.jpg')).toBe('/assets/images/Sword_1.jpg');
    expect(relicIconPath('r20')).toContain('rel_prism_of_mastery');
    expect(Object.keys(RELIC_ICONS).length).toBe(15);
  });
});
