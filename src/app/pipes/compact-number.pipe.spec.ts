import { CompactNumberPipe } from './compact-number.pipe';

describe('CompactNumberPipe', () => {
  const pipe = new CompactNumberPipe();

  it('keeps integers below 10,000 exact', () => {
    expect(pipe.transform(0)).toBe('0');
    expect(pipe.transform(999)).toBe('999');
    expect(pipe.transform(9999)).toBe('9999');
  });
  it('abbreviates K, M, B, T', () => {
    expect(pipe.transform(12345)).toBe('12.3K');
    expect(pipe.transform(1234567)).toBe('1.2M');
    expect(pipe.transform(5e9)).toBe('5.0B');
    expect(pipe.transform(2.5e12)).toBe('2.5T');
  });
  it('promotes a tier on rounding', () => {
    expect(pipe.transform(999999)).toBe('1.0M');
  });
  it('uses exponent notation beyond T', () => {
    expect(pipe.transform(1e15)).toBe('1.0e15');
  });
  it('handles negatives and decimals', () => {
    expect(pipe.transform(-25000)).toBe('-25.0K');
    expect(pipe.transform(12.345)).toBe('12.3');
  });
  it('groups exact integers when asked', () => {
    expect(pipe.transform(1125, 1, true)).toBe('1,125');
    expect(pipe.transform(999, 1, true)).toBe('999');
    expect(pipe.transform(12345, 1, true)).toBe('12.3K');
  });
  it('returns a dash for invalid input', () => {
    expect(pipe.transform(NaN)).toBe('—');
    expect(pipe.transform(Infinity)).toBe('—');
    expect(pipe.transform(undefined)).toBe('—');
    expect(pipe.transform(null)).toBe('—');
  });
});

import { rarityColor, rarityLabel } from './rarity';

describe('rarity helpers', () => {
  it('gives set items their own token and label', () => {
    const set: any = { rarity: 'Mythic', setId: 'x' };
    expect(rarityColor(set)).toBe('var(--rarity-set)');
    expect(rarityLabel(set)).toBe('Set (Mythic)');
  });
  it('maps plain rarity to a var', () => {
    expect(rarityColor({ rarity: 'Legendary' } as any)).toBe('var(--rarity-legendary)');
    expect(rarityLabel({ rarity: 'Rare' } as any)).toBe('Rare');
  });
});
