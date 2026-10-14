import { extraMetadata, SaveData } from './save-load.service';

describe('slot metadata extras', () => {
  const base = (player: any) => ({ player } as unknown as SaveData);

  it('reads class id, best reforge rank and main-hand tier', () => {
    const m = extraMetadata(base({
      classState: { classId: 'mage', skillLevels: {} },
      inventory: { slots: [
        { slot: 'Main Hand', item: { rarity: 'Epic', reforgeRank: 1 } },
        { slot: 'Head', item: { rarity: 'Rare', reforgeRank: 3 } },
        { slot: 'Back', item: null }
      ] }
    }));
    expect(m.classId).toBe('mage');
    expect(m.reforgeRank).toBe(3);
    expect(m.weaponTier).toBe('Epic');
  });

  it('returns nothing for old saves without the data', () => {
    expect(extraMetadata(base({}))).toEqual({});
    expect(extraMetadata(base({ inventory: { slots: [] } }))).toEqual({ reforgeRank: 0 });
  });
});
