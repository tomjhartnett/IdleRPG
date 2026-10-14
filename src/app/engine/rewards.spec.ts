import { baseGold, bossPayout, gatedXp, isBossAttempt, isGatedLevel, lootLevel, victoryXp, xpToNextLevelFor, XP_GAP_TUNING } from './rewards';
import { bossZoneForMilestone, zoneForLevel, rollCreature, ZONES } from './zones';
import { Player } from '../models/entity.model';
import { InventorySet } from '../models/inventory-set.model';

describe('rewards', () => {
  it('xpToNextLevelFor matches Player.xpToNextLevel', () => {
    [1, 7, 24, 25, 99, 250].forEach(level => {
      const p = new Player(new InventorySet([]), level);
      expect(xpToNextLevelFor(level)).toBe(p.xpToNextLevel);
    });
  });

  it('caps XP one short of the next level on an uncleared milestone', () => {
    const need = xpToNextLevelFor(25);
    expect(gatedXp(25, 0, need * 5, [])).toBe(need - 1);
    expect(gatedXp(25, need - 1, 100, [])).toBe(0);
    expect(gatedXp(25, 0, need * 5, [25])).toBe(need * 5);
  });

  it('caps a large gain that would cross a milestone', () => {
    const toReach25 = xpToNextLevelFor(24);
    const granted = gatedXp(24, 0, toReach25 + 10 * xpToNextLevelFor(25), []);
    expect(granted).toBe(toReach25 + xpToNextLevelFor(25) - 1);
  });

  it('gates only uncleared milestone levels, every 4th fight a boss', () => {
    expect(isGatedLevel(25, [])).toBeTrue();
    expect(isGatedLevel(25, [25])).toBeFalse();
    expect(isGatedLevel(26, [])).toBeFalse();
    expect([0, 1, 2, 3, 4].map(isBossAttempt)).toEqual([true, false, false, false, true]);
  });

  it('pays the full boss reward on a first clear and 25% on repeats', () => {
    const first = bossPayout(50, true);
    const repeat = bossPayout(50, false);
    expect(first.setTokens).toBeGreaterThan(repeat.setTokens);
    expect(first.skillPoints).toBeGreaterThan(0);
    expect(repeat.skillPoints).toBe(0);
    expect(repeat.gold).toBe(Math.floor(first.gold * 0.25));
  });

  it('scales base gold with level, rarity and tier', () => {
    expect(baseGold(50, 'Common')).toBeGreaterThan(baseGold(10, 'Common'));
    expect(baseGold(10, 'Epic')).toBeGreaterThan(baseGold(10, 'Common'));
    expect(baseGold(10, 'Common', 2)).toBeGreaterThan(baseGold(10, 'Common', 1));
    expect(baseGold(1, 'Common', 0)).toBeGreaterThanOrEqual(1);
  });

  it('gives catch-up XP for a weak weapon and integral loot levels', () => {
    expect(victoryXp(100, 30, 10, 0, 1)).toBe(300);
    expect(victoryXp(100, 30, 30, 0.5, 2)).toBe(300);
    expect(victoryXp(100, 30, 60, 0, 1)).toBe(200);
    expect(victoryXp(100, 10, 60, 0, 1)).toBe(600); // blast side: 6x, under XP_GAP_TUNING.blastCap
    expect(victoryXp(100, 1, 60, 0, 1)).toBe(100 * XP_GAP_TUNING.blastCap);
    expect(victoryXp(100, 60, 1, 0, 1)).toBe(100 * XP_GAP_TUNING.catchUpCap);
    expect(lootLevel(10.6, 9, 1.4)).toBe(9);
    expect(lootLevel(20, 20, 0.7)).toBe(14);
    expect(lootLevel(40, 40, 3)).toBe(40);
  });
});

describe('zones', () => {
  it('maps level bands to zones and cycles as Corrupted', () => {
    expect(zoneForLevel(1).zone.name).toBe('Greenwood Vale');
    expect(zoneForLevel(24).zone.name).toBe('Greenwood Vale');
    expect(zoneForLevel(25).zone.name).toBe('Mirefen Marsh');
    expect(zoneForLevel(149).zone.name).toBe('Burning Wastes');
    expect(zoneForLevel(150).name).toBe('Corrupted Greenwood Vale');
    expect(ZONES.length).toBe(6);
  });

  it('names the milestone boss after the zone being left', () => {
    expect(bossZoneForMilestone(25).bossName).toBe('Gnarlfang the Gnoll Chieftain');
    expect(bossZoneForMilestone(50).bossName).toBe('The Bog Mother');
    expect(rollCreature(30, () => 0)).toBe('Fishman Raider');
  });
});
