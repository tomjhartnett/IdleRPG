import { RarityColorPipe, RarityLabelPipe } from './rarity.pipes';
import { rarityColor, rarityLabel } from './rarity';

describe('rarity helpers and pipes', () => {
  const rarities = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'] as const;

  describe('rarityLabel', () => {
    it('returns empty string for null/undefined', () => {
      expect(rarityLabel(null)).toBe('');
      expect(rarityLabel(undefined)).toBe('');
    });
    it('returns the rarity for plain items', () => {
      for (const r of rarities) expect(rarityLabel({ rarity: r })).toBe(r);
    });
    it('wraps set items', () => {
      expect(rarityLabel({ rarity: 'Rare', setId: 'x' })).toBe('Set (Rare)');
    });
    it('appends reforge rank and reinforce level', () => {
      expect(rarityLabel({ rarity: 'Mythic', reforgeRank: 2 })).toBe('Mythic ★2');
      expect(rarityLabel({ rarity: 'Epic', reinforceLevel: 3 })).toBe('Epic +3');
      expect(rarityLabel({ rarity: 'Mythic', setId: 's', reforgeRank: 1, reinforceLevel: 4 })).toBe('Set (Mythic) ★1 +4');
    });
    it('ignores zero rank and level', () => {
      expect(rarityLabel({ rarity: 'Common', reforgeRank: 0, reinforceLevel: 0 })).toBe('Common');
    });
  });

  describe('rarityColor', () => {
    it('falls back to secondary text for null/undefined', () => {
      expect(rarityColor(null)).toBe('var(--text-secondary)');
      expect(rarityColor(undefined)).toBe('var(--text-secondary)');
    });
    it('maps each rarity to its css variable', () => {
      for (const r of rarities) expect(rarityColor({ rarity: r })).toBe(`var(--rarity-${r.toLowerCase()})`);
    });
    it('uses the set token for set items', () => {
      expect(rarityColor({ rarity: 'Mythic', setId: 'x' })).toBe('var(--rarity-set)');
    });
  });

  describe('RarityLabelPipe', () => {
    const pipe = new RarityLabelPipe();
    it('delegates to rarityLabel', () => {
      expect(pipe.transform(null)).toBe('');
      expect(pipe.transform({ rarity: 'Rare', setId: 's' } as any)).toBe('Set (Rare)');
    });
  });

  describe('RarityColorPipe', () => {
    const pipe = new RarityColorPipe();
    it('delegates to rarityColor', () => {
      expect(pipe.transform(undefined)).toBe('var(--text-secondary)');
      expect(pipe.transform({ rarity: 'Epic' } as any)).toBe('var(--rarity-epic)');
    });
  });
});
