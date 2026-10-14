import {
  CORRUPTED_ZONES, GOBLIN_CHANCE, MIMIC_CHANCE, ZONES, addCorruptionAffixes, corruptionExtraAffixes,
  corruptionLootMultiplier, corruptionTierForLevel, rollRareSpawn, zoneForLevel
} from './zones';
import { creatureArtId } from '../data/creature-art';

/** Small seeded PRNG (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('zones: Corrupted rosters (Patch E)', () => {
  it('keeps normal zones below level 150 and has no Corruption tier there', () => {
    expect(zoneForLevel(149).zone.id).toBe('wastes');
    expect(corruptionTierForLevel(149)).toBe(0);
    expect(zoneForLevel(149).corrupted).toBeFalse();
  });

  it('every level from 1 to 1000 resolves to a zone with art for every creature', () => {
    for (let level = 1; level <= 1000; level += 7) {
      const z = zoneForLevel(level);
      expect(z.zone.creatures.length).toBeGreaterThanOrEqual(5);
      for (const n of [...z.zone.creatures, z.zone.boss]) expect(creatureArtId(n)).withContext(`${level} ${n}`).not.toBeNull();
    }
  });

  it('moves into the Corrupted rosters at 150 and bumps the tier per cycle', () => {
    expect(zoneForLevel(150).zone.id).toBe(CORRUPTED_ZONES[0].id);
    expect(zoneForLevel(150).name).toBe('Corrupted ' + CORRUPTED_ZONES[0].name);
    expect(corruptionTierForLevel(150)).toBe(1);
    expect(corruptionTierForLevel(249)).toBe(1);
    expect(corruptionTierForLevel(250)).toBe(2);
    expect(zoneForLevel(250).zone.id).toBe(CORRUPTED_ZONES[0].id);
    expect(zoneForLevel(250).name).toBe('Corrupted II ' + CORRUPTED_ZONES[0].name);
    expect(corruptionTierForLevel(350)).toBe(3);
    expect(ZONES.length).toBe(6);
  });

  it('raises the loot multiplier 10% per tier and caps extra affixes', () => {
    expect(corruptionLootMultiplier(0)).toBe(1);
    expect(corruptionLootMultiplier(1)).toBeCloseTo(1.1, 10);
    expect(corruptionLootMultiplier(3)).toBeCloseTo(1.3, 10);
    expect(corruptionExtraAffixes(0)).toBe(0);
    expect(corruptionExtraAffixes(1)).toBe(1);
    expect(corruptionExtraAffixes(4)).toBe(2);
    expect(corruptionExtraAffixes(50)).toBe(2);
  });

  it('adds distinct guaranteed affixes only in Corrupted tiers', () => {
    const pool = ['a', 'b', 'c', 'd'];
    expect(addCorruptionAffixes(['a'], 0, pool)).toEqual(['a']);
    const one = addCorruptionAffixes(['a'], 1, pool, seeded(1));
    expect(one.length).toBe(2);
    expect(new Set(one).size).toBe(2);
    expect(addCorruptionAffixes(['a'], 9, pool, seeded(2)).length).toBe(3);
  });
});

describe('zones: rare spawn roll (Patch C)', () => {
  it('is deterministic at the boundaries', () => {
    expect(rollRareSpawn(() => 0)).toBe('mimic');
    expect(rollRareSpawn(() => MIMIC_CHANCE)).toBe('goblin');
    expect(rollRareSpawn(() => MIMIC_CHANCE + GOBLIN_CHANCE)).toBeNull();
    expect(rollRareSpawn(() => 0.99)).toBeNull();
  });

  it('rolls about 1.5% goblins and 0.5% mimics over a seeded run', () => {
    const rnd = seeded(12345);
    let goblins = 0, mimics = 0;
    const n = 200000;
    for (let i = 0; i < n; i++) {
      const r = rollRareSpawn(rnd);
      if (r === 'goblin') goblins++; else if (r === 'mimic') mimics++;
    }
    expect(goblins / n).toBeGreaterThan(0.013);
    expect(goblins / n).toBeLessThan(0.017);
    expect(mimics / n).toBeGreaterThan(0.004);
    expect(mimics / n).toBeLessThan(0.006);
  });
});
