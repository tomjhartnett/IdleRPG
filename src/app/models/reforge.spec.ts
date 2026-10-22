import { maxReforgeRank, nextRarity, RARITY_ORDER, Weapon } from './item.model';

/**
 * Reforge Rank keeps the rebirth loop endless.
 *
 * The rarity ladder terminates at Mythic. Before Reforge Ranks, canUpgradeWeapon
 * returned false at that point and the core loop simply stopped. These tests pin both
 * halves of the new behaviour: the ladder climbs, then ranks take over.
 */

function makeWeapon(rarity: Weapon['rarity'], reforgeRank = 0): Weapon {
  const weapon = new Weapon(
    'Test Blade', 'Main Hand', '', 10, 20, 1.0, 10, 20, 1.0, 'Sword',
    5, [{ stat: 'Strength', amount: 10 }], [{ stat: 'Strength', amount: 10 }], rarity
  );
  weapon.reforgeRank = reforgeRank;
  return weapon;
}

describe('Rarity ladder', () => {
  it('climbs one tier at a time', () => {
    expect(nextRarity('Common')).toBe('Uncommon');
    expect(nextRarity('Uncommon')).toBe('Rare');
    expect(nextRarity('Rare')).toBe('Epic');
    expect(nextRarity('Epic')).toBe('Legendary');
    expect(nextRarity('Legendary')).toBe('Mythic');
  });

  it('returns null at the top rather than wrapping to a lower tier', () => {
    // The previous implementation fell through to an "Uncommon" default here, which
    // would have downgraded a Mythic weapon five tiers.
    expect(nextRarity('Mythic')).toBeNull();
  });

  it('never returns a rarity weaker than its input', () => {
    RARITY_ORDER.forEach((rarity, index) => {
      const next = nextRarity(rarity);
      if (next !== null) {
        expect(RARITY_ORDER.indexOf(next)).toBeGreaterThan(index);
      }
    });
  });
});

describe('Reforge Rank', () => {
  it('is zero on a fresh weapon and contributes no power', () => {
    const weapon = makeWeapon('Common');
    expect(weapon.reforgeRank).toBe(0);
    expect(weapon.reforgeMultiplier).toBe(1);
    expect(weapon.powerMultiplier).toBe(1);
  });

  it('compounds 25% power per rank', () => {
    expect(makeWeapon('Mythic', 1).reforgeMultiplier).toBeCloseTo(1.25);
    expect(makeWeapon('Mythic', 2).reforgeMultiplier).toBeCloseTo(1.5625);
    expect(makeWeapon('Mythic', 4).reforgeMultiplier).toBeCloseTo(2.4414, 3);
  });

  it('is worth the same relative gain at every rank', () => {
    // Additive scaling made late reforges nearly worthless (+5% at rank 15), which is
    // a bad trade for resetting the run. Every step should be worth the same +25%.
    for (const rank of [0, 1, 5, 15, 30]) {
      const current = makeWeapon('Mythic', rank).reforgeMultiplier;
      const next = makeWeapon('Mythic', rank + 1).reforgeMultiplier;
      expect(next / current).toBeCloseTo(1.25, 5);
    }
  });

  it('compounds with reinforcement rather than replacing it', () => {
    const weapon = makeWeapon('Mythic', 2);
    weapon.reinforceLevel = 3;

    expect(weapon.reinforceMultiplier).toBeCloseTo(1.3);
    expect(weapon.reforgeMultiplier).toBeCloseTo(1.5625);
    expect(weapon.powerMultiplier).toBeCloseTo(1.3 * 1.5625);
  });

  it('scales damage and stats', () => {
    const plain = makeWeapon('Mythic', 0);
    const reforged = makeWeapon('Mythic', 4);

    expect(reforged.minDamage).toBeGreaterThan(plain.minDamage);
    expect(reforged.maxDamage).toBeGreaterThan(plain.maxDamage);
    expect(reforged.strength).toBeGreaterThan(plain.strength);
  });

  it('grows without bound, so the loop never terminates', () => {
    let last = 0;
    for (let rank = 0; rank < 100; rank++) {
      const power = makeWeapon('Mythic', rank).powerMultiplier;
      expect(power).toBeGreaterThan(last);
      last = power;
    }
  });

  it('labels the tier for display', () => {
    expect(makeWeapon('Legendary', 0).tierLabel).toBe('Legendary');
    expect(makeWeapon('Mythic', 0).tierLabel).toBe('Mythic');
    expect(makeWeapon('Mythic', 3).tierLabel).toBe('Mythic ★3');
  });
});

describe('maxReforgeRank', () => {
  it('is floor(level / 10)', () => {
    const cases: [number, number][] = [[0, 0], [3, 0], [9, 0], [10, 1], [19, 1], [20, 2], [25, 2], [200, 20]];
    for (const [level, cap] of cases) expect(maxReforgeRank(level)).toBe(cap);
  });

  it('is 0 for NaN, negative and non-finite levels', () => {
    expect(maxReforgeRank(NaN)).toBe(0);
    expect(maxReforgeRank(-5)).toBe(0);
    expect(maxReforgeRank(Infinity)).toBe(0);
  });

  it('is exposed as Item.reforgeCap', () => {
    const weapon = makeWeapon('Mythic');
    expect(weapon.reforgeCap).toBe(0);
    weapon.level = 25;
    expect(weapon.reforgeCap).toBe(2);
  });
});
