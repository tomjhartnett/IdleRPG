import { ITEM_ICON_POOLS, RELIC_ICONS, assetUrl, relicIconPath, ARMOR_ICON_POOLS, ARMOR_TYPES, ARMOR_SLOTS, armorIconFits } from './art';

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

describe('armour pools by type', () => {
  it('every armour type has a pool for every armour slot, with files named arm_*', () => {
    for (const t of ARMOR_TYPES) {
      for (const slot of ARMOR_SLOTS) {
        const pool = ARMOR_ICON_POOLS[t][slot];
        expect(pool?.length).withContext(`${t} ${slot}`).toBeGreaterThan(0);
        pool.forEach(i => expect(i.path).toContain('/armor/arm_'));
      }
    }
    expect(armorIconFits('Cloth', 'Chest', 'gen/items/armor/arm_robe.webp')).toBeTrue();
    expect(armorIconFits('Plate', 'Chest', 'gen/items/armor/arm_robe.webp')).toBeFalse();
  });
});
