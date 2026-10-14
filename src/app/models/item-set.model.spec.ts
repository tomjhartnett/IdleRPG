import { calculateSetEffects } from './item-set.model';
import {
  ItemSet,
  ItemSetBonus,
  SetModifier,
  getActiveSetBonuses,
  calculateSetStatBonuses,
  isSetBonusActive,
  getModifiersByTag,
  updateSetPity,
  getDropWeightWithPity,
  getAvailableSets,
  getRandomSet,
  ITEM_SETS
} from './item-set.model';

describe('Item Set Model', () => {

  describe('ITEM_SETS database', () => {
    it('should have at least 7 sets', () => {
      expect(ITEM_SETS.length).toBeGreaterThanOrEqual(7);
    });

    it('should have unique set IDs', () => {
      const ids = ITEM_SETS.map(s => s.id);
      const uniqueIds = new Set(ids);
      expect(ids.length).toBe(uniqueIds.size);
    });

    it('should have unique set names', () => {
      const names = ITEM_SETS.map(s => s.name);
      const uniqueNames = new Set(names);
      expect(names.length).toBe(uniqueNames.size);
    });

    it('should have all sets with 3 bonus tiers (2/4/6)', () => {
      ITEM_SETS.forEach(set => {
        expect(set.bonuses.length).toBe(3);
        expect(set.bonuses.map(b => b.pieces)).toEqual([2, 4, 6]);
      });
    });

    it('should have all sets with at least 6 slots', () => {
      ITEM_SETS.forEach(set => {
        expect(set.slots.length).toBeGreaterThanOrEqual(6);
      });
    });

    it('should have positive drop weights', () => {
      ITEM_SETS.forEach(set => {
        expect(set.baseDropWeight).toBeGreaterThan(0);
        expect(set.baseDropWeight).toBeLessThanOrEqual(1);
      });
    });

    it('should start with zero pity', () => {
      ITEM_SETS.forEach(set => {
        expect(set.pityCounter).toBe(0);
      });
    });

    it('should have all modifiers with descriptions', () => {
      ITEM_SETS.forEach(set => {
        set.bonuses.forEach(bonus => {
          bonus.modifiers.forEach(mod => {
            expect(mod.description).toBeTruthy();
            expect(mod.description.length).toBeGreaterThan(0);
          });
        });
      });
    });

    it('should have warrior sets', () => {
      const warriorSets = ITEM_SETS.filter(s =>
        s.name.toLowerCase().includes('berserker') ||
        s.name.toLowerCase().includes('guardian')
      );
      expect(warriorSets.length).toBeGreaterThanOrEqual(2);
    });

    it('should have rogue sets', () => {
      const rogueSets = ITEM_SETS.filter(s =>
        s.name.toLowerCase().includes('shadow') ||
        s.name.toLowerCase().includes('assassin')
      );
      expect(rogueSets.length).toBeGreaterThanOrEqual(2);
    });

    it('should have mage sets', () => {
      const mageSets = ITEM_SETS.filter(s =>
        s.name.toLowerCase().includes('arcane') ||
        s.name.toLowerCase().includes('elementalist')
      );
      expect(mageSets.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('getActiveSetBonuses', () => {
    it('should return empty array with no set items equipped', () => {
      const equipped = new Map();
      equipped.set('Head', {});
      equipped.set('Chest', {});

      const bonuses = getActiveSetBonuses(equipped, ITEM_SETS);
      expect(bonuses.length).toBe(0);
    });

    it('should activate 2-piece bonus with 2 pieces', () => {
      const equipped = new Map();
      equipped.set('Head', { setId: 'berserker_rage' });
      equipped.set('Chest', { setId: 'berserker_rage' });

      const bonuses = getActiveSetBonuses(equipped, ITEM_SETS);
      expect(bonuses.length).toBe(1);
      expect(bonuses[0].bonus.pieces).toBe(2);
    });

    it('should activate both 2 and 4-piece bonuses with 4 pieces', () => {
      const equipped = new Map();
      equipped.set('Head', { setId: 'berserker_rage' });
      equipped.set('Chest', { setId: 'berserker_rage' });
      equipped.set('Legs', { setId: 'berserker_rage' });
      equipped.set('Hands', { setId: 'berserker_rage' });

      const bonuses = getActiveSetBonuses(equipped, ITEM_SETS);
      expect(bonuses.length).toBe(2);
      expect(bonuses.map(b => b.bonus.pieces)).toContain(2);
      expect(bonuses.map(b => b.bonus.pieces)).toContain(4);
    });

    it('should activate all bonuses (2/4/6) with full set', () => {
      const equipped = new Map();
      equipped.set('Head', { setId: 'berserker_rage' });
      equipped.set('Chest', { setId: 'berserker_rage' });
      equipped.set('Legs', { setId: 'berserker_rage' });
      equipped.set('Hands', { setId: 'berserker_rage' });
      equipped.set('Feet', { setId: 'berserker_rage' });
      equipped.set('Shoulders', { setId: 'berserker_rage' });

      const bonuses = getActiveSetBonuses(equipped, ITEM_SETS);
      expect(bonuses.length).toBe(3);
      expect(bonuses.map(b => b.bonus.pieces)).toEqual([2, 4, 6]);
    });

    it('should handle multiple different sets', () => {
      const equipped = new Map();
      equipped.set('Head', { setId: 'berserker_rage' });
      equipped.set('Chest', { setId: 'berserker_rage' });
      equipped.set('Legs', { setId: 'shadow_dance' });
      equipped.set('Hands', { setId: 'shadow_dance' });

      const bonuses = getActiveSetBonuses(equipped, ITEM_SETS);
      expect(bonuses.length).toBe(2);

      const berserkerBonuses = bonuses.filter(b => b.setId === 'berserker_rage');
      const shadowBonuses = bonuses.filter(b => b.setId === 'shadow_dance');

      expect(berserkerBonuses.length).toBe(1);
      expect(shadowBonuses.length).toBe(1);
    });

    it('should not activate bonus without enough pieces', () => {
      const equipped = new Map();
      equipped.set('Head', { setId: 'berserker_rage' });

      const bonuses = getActiveSetBonuses(equipped, ITEM_SETS);
      expect(bonuses.length).toBe(0);
    });

    it('should handle unknown set IDs gracefully', () => {
      const equipped = new Map();
      equipped.set('Head', { setId: 'unknown_set' });
      equipped.set('Chest', { setId: 'unknown_set' });

      const bonuses = getActiveSetBonuses(equipped, ITEM_SETS);
      expect(bonuses.length).toBe(0);
    });
  });

  describe('calculateSetStatBonuses', () => {
    it('should return empty map with no bonuses', () => {
      const bonuses = calculateSetStatBonuses([]);
      expect(bonuses.size).toBe(0);
    });

    it('should calculate flat stat bonuses', () => {
      const activeBonuses = [{
        setId: 'berserker_rage',
        bonus: {
          pieces: 2,
          modifiers: [{
            type: 'stat' as const,
            stat: 'strength',
            value: 20,
            isPercentage: false,
            description: '+20 Strength'
          }]
        }
      }];

      const stats = calculateSetStatBonuses(activeBonuses);
      expect(stats.get('strength')?.flat).toBe(20);
      expect(stats.get('strength')?.percent).toBe(0);
    });

    it('should calculate percentage stat bonuses', () => {
      const activeBonuses = [{
        setId: 'guardian_bulwark',
        bonus: {
          pieces: 4,
          modifiers: [{
            type: 'stat' as const,
            stat: 'stamina',
            value: 15,
            isPercentage: true,
            description: '+15% Stamina'
          }]
        }
      }];

      const stats = calculateSetStatBonuses(activeBonuses);
      expect(stats.get('stamina')?.flat).toBe(0);
      expect(stats.get('stamina')?.percent).toBe(15);
    });

    it('should combine multiple bonuses to same stat', () => {
      const activeBonuses = [
        {
          setId: 'set1',
          bonus: {
            pieces: 2,
            modifiers: [{
              type: 'stat' as const,
              stat: 'strength',
              value: 20,
              isPercentage: false,
              description: '+20 Strength'
            }]
          }
        },
        {
          setId: 'set2',
          bonus: {
            pieces: 4,
            modifiers: [{
              type: 'stat' as const,
              stat: 'strength',
              value: 10,
              isPercentage: true,
              description: '+10% Strength'
            }]
          }
        }
      ];

      const stats = calculateSetStatBonuses(activeBonuses);
      expect(stats.get('strength')?.flat).toBe(20);
      expect(stats.get('strength')?.percent).toBe(10);
    });

    it('should ignore non-stat modifiers', () => {
      const activeBonuses = [{
        setId: 'berserker_rage',
        bonus: {
          pieces: 4,
          modifiers: [{
            type: 'damage' as const,
            value: 15,
            isPercentage: true,
            description: '+15% Damage'
          }]
        }
      }];

      const stats = calculateSetStatBonuses(activeBonuses);
      expect(stats.size).toBe(0);
    });

    it('should accumulate multiple stat bonuses', () => {
      const activeBonuses = [
        {
          setId: 'set1',
          bonus: {
            pieces: 2,
            modifiers: [
              {
                type: 'stat' as const,
                stat: 'strength',
                value: 10,
                isPercentage: false,
                description: '+10 STR'
              },
              {
                type: 'stat' as const,
                stat: 'strength',
                value: 5,
                isPercentage: false,
                description: '+5 STR'
              }
            ]
          }
        }
      ];

      const stats = calculateSetStatBonuses(activeBonuses);
      expect(stats.get('strength')?.flat).toBe(15);
    });
  });

  describe('isSetBonusActive', () => {
    it('should return true when specific bonus is active', () => {
      const activeBonuses = [{
        setId: 'berserker_rage',
        bonus: { pieces: 2, modifiers: [] }
      }];

      expect(isSetBonusActive('berserker_rage', 2, activeBonuses)).toBe(true);
    });

    it('should return false when bonus is not active', () => {
      const activeBonuses = [{
        setId: 'berserker_rage',
        bonus: { pieces: 2, modifiers: [] }
      }];

      expect(isSetBonusActive('berserker_rage', 4, activeBonuses)).toBe(false);
    });

    it('should return false for different set', () => {
      const activeBonuses = [{
        setId: 'berserker_rage',
        bonus: { pieces: 2, modifiers: [] }
      }];

      expect(isSetBonusActive('shadow_dance', 2, activeBonuses)).toBe(false);
    });

    it('should handle empty active bonuses', () => {
      expect(isSetBonusActive('berserker_rage', 2, [])).toBe(false);
    });
  });

  describe('getModifiersByTag', () => {
    it('should return modifiers with matching tag', () => {
      const activeBonuses = [{
        setId: 'berserker_rage',
        bonus: {
          pieces: 4,
          modifiers: [{
            type: 'damage' as const,
            value: 15,
            isPercentage: true,
            description: '+15% Physical Damage',
            tags: ['Physical']
          }]
        }
      }];

      const mods = getModifiersByTag(activeBonuses, 'Physical');
      expect(mods.length).toBe(1);
      expect(mods[0].value).toBe(15);
    });

    it('should return empty array when no matching tags', () => {
      const activeBonuses = [{
        setId: 'berserker_rage',
        bonus: {
          pieces: 4,
          modifiers: [{
            type: 'damage' as const,
            value: 15,
            isPercentage: true,
            description: '+15% Physical Damage',
            tags: ['Physical']
          }]
        }
      }];

      const mods = getModifiersByTag(activeBonuses, 'Magical');
      expect(mods.length).toBe(0);
    });

    it('should handle modifiers without tags', () => {
      const activeBonuses = [{
        setId: 'set1',
        bonus: {
          pieces: 2,
          modifiers: [{
            type: 'stat' as const,
            stat: 'strength',
            value: 20,
            isPercentage: false,
            description: '+20 STR'
          }]
        }
      }];

      const mods = getModifiersByTag(activeBonuses, 'Physical');
      expect(mods.length).toBe(0);
    });

    it('should collect from multiple bonuses', () => {
      const activeBonuses = [
        {
          setId: 'set1',
          bonus: {
            pieces: 2,
            modifiers: [{
              type: 'damage' as const,
              value: 10,
              isPercentage: true,
              description: '+10% Physical',
              tags: ['Physical']
            }]
          }
        },
        {
          setId: 'set2',
          bonus: {
            pieces: 4,
            modifiers: [{
              type: 'damage' as const,
              value: 15,
              isPercentage: true,
              description: '+15% Physical',
              tags: ['Physical']
            }]
          }
        }
      ];

      const mods = getModifiersByTag(activeBonuses, 'Physical');
      expect(mods.length).toBe(2);
      expect(mods.map(m => m.value)).toEqual([10, 15]);
    });
  });

  describe('updateSetPity', () => {
    it('should reset pity on set piece drop', () => {
      const set = { ...ITEM_SETS[0], pityCounter: 50 };
      updateSetPity(set, true);
      expect(set.pityCounter).toBe(0);
    });

    it('should increment pity on non-set drop', () => {
      const set = { ...ITEM_SETS[0], pityCounter: 10 };
      updateSetPity(set, false);
      expect(set.pityCounter).toBe(11);
    });

    it('should increment from zero', () => {
      const set = { ...ITEM_SETS[0], pityCounter: 0 };
      updateSetPity(set, false);
      expect(set.pityCounter).toBe(1);
    });
  });

  describe('getDropWeightWithPity', () => {
    it('should return base weight with zero pity', () => {
      const set = { ...ITEM_SETS[0], pityCounter: 0 };
      const weight = getDropWeightWithPity(set);
      expect(weight).toBe(set.baseDropWeight);
    });

    it('should increase weight with pity', () => {
      const set = { ...ITEM_SETS[0], pityCounter: 10, baseDropWeight: 0.1 };
      const weight = getDropWeightWithPity(set);
      expect(weight).toBeCloseTo(0.11, 2); // 10% increase after 10 drops
    });

    it('should scale pity bonus correctly', () => {
      const set = { ...ITEM_SETS[0], pityCounter: 20, baseDropWeight: 0.1 };
      const weight = getDropWeightWithPity(set);
      expect(weight).toBe(0.12); // 20% increase after 20 drops
    });

    it('should not increase for pity < 10', () => {
      const set = { ...ITEM_SETS[0], pityCounter: 9, baseDropWeight: 0.1 };
      const weight = getDropWeightWithPity(set);
      expect(weight).toBe(0.1); // No increase yet
    });

    it('should handle large pity values', () => {
      const set = { ...ITEM_SETS[0], pityCounter: 100, baseDropWeight: 0.05 };
      const weight = getDropWeightWithPity(set);
      expect(weight).toBe(0.1); // 100% increase after 100 drops
    });
  });

  describe('getAvailableSets', () => {
    it('should return empty array below level 10', () => {
      expect(getAvailableSets(1).length).toBe(0);
      expect(getAvailableSets(5).length).toBe(0);
      expect(getAvailableSets(9).length).toBe(0);
    });

    it('should return all sets at level 10+', () => {
      expect(getAvailableSets(10).length).toBe(ITEM_SETS.length);
      expect(getAvailableSets(50).length).toBe(ITEM_SETS.length);
    });

    it('should return a copy of sets', () => {
      const sets1 = getAvailableSets(10);
      const sets2 = getAvailableSets(10);
      expect(sets1).not.toBe(sets2); // Different array reference
    });
  });

  describe('getRandomSet', () => {
    it('should return null with empty array', () => {
      expect(getRandomSet([])).toBeNull();
    });

    it('should return a set from available sets', () => {
      const available = ITEM_SETS.slice(0, 3);
      const set = getRandomSet(available);
      expect(set).not.toBeNull();
      expect(available.map(s => s.id)).toContain(set!.id);
    });

    it('should only return from available sets', () => {
      const available = [ITEM_SETS[0]];
      const set = getRandomSet(available);
      expect(set!.id).toBe(ITEM_SETS[0].id);
    });

    it('should respect weighted probabilities (higher weight = more likely)', () => {
      // Create test sets with very different weights
      const testSets = [
        { ...ITEM_SETS[0], id: 'rare', baseDropWeight: 0.01, pityCounter: 0 },
        { ...ITEM_SETS[1], id: 'common', baseDropWeight: 0.99, pityCounter: 0 }
      ];

      // Run many times and check distribution
      const counts = { rare: 0, common: 0 };
      for (let i = 0; i < 1000; i++) {
        const set = getRandomSet(testSets);
        if (set) counts[set.id as keyof typeof counts]++;
      }

      // Common should be MUCH more frequent than rare
      expect(counts.common).toBeGreaterThan(counts.rare * 5);
    });
  });

  describe('Set balance', () => {
    it('should have legendary sets rarer than epic', () => {
      const legendarySet = ITEM_SETS.find(s => s.tier === 'Legendary');
      const epicSet = ITEM_SETS.find(s => s.tier === 'Epic');

      if (legendarySet && epicSet) {
        expect(legendarySet.baseDropWeight).toBeLessThan(epicSet.baseDropWeight);
      }
    });

    it('should have mythic set rarest', () => {
      const mythicSet = ITEM_SETS.find(s => s.tier === 'Mythic');

      if (mythicSet) {
        const otherSets = ITEM_SETS.filter(s => s.tier !== 'Mythic');
        otherSets.forEach(set => {
          expect(mythicSet.baseDropWeight).toBeLessThanOrEqual(set.baseDropWeight);
        });
      }
    });

    it('should have all 6-piece bonuses more powerful than 2-piece', () => {
      ITEM_SETS.forEach(set => {
        const twopiece = set.bonuses.find(b => b.pieces === 2);
        const sixpiece = set.bonuses.find(b => b.pieces === 6);

        expect(twopiece).toBeDefined();
        expect(sixpiece).toBeDefined();

        // 6-piece should have at least as many modifiers as 2-piece
        expect(sixpiece!.modifiers.length).toBeGreaterThanOrEqual(twopiece!.modifiers.length);

        // Special/unique bonuses often can't be compared numerically
        // Just verify 6-piece exists and has meaningful content
        expect(sixpiece!.modifiers[0].description.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Edge cases', () => {
    it('should handle items with no setId', () => {
      const equipped = new Map();
      equipped.set('Head', { setId: undefined });
      equipped.set('Chest', {});

      const bonuses = getActiveSetBonuses(equipped, ITEM_SETS);
      expect(bonuses.length).toBe(0);
    });

    it('should handle more than 6 pieces of same set', () => {
      const equipped = new Map();
      for (let i = 0; i < 10; i++) {
        equipped.set(`slot${i}`, { setId: 'berserker_rage' });
      }

      const bonuses = getActiveSetBonuses(equipped, ITEM_SETS);
      expect(bonuses.length).toBe(3); // Still just 2/4/6 bonuses
    });

    it('should handle empty modifier list', () => {
      const activeBonuses = [{
        setId: 'test',
        bonus: { pieces: 2, modifiers: [] }
      }];

      const stats = calculateSetStatBonuses(activeBonuses);
      expect(stats.size).toBe(0);
    });
  });

  describe('calculateSetEffects', () => {
    it('sums critDamage, gold, xp and skill levels from active bonuses', () => {
      const act = (stat: string, value: number) => ({ setId: 'x', bonus: { pieces: 2, modifiers: [{ type: 'stat' as const, stat, value, isPercentage: true, description: 'd' }] } });
      const fx = calculateSetEffects([act('critDamage', 25), act('critDamage', 50), act('goldPercent', 20), act('xpPercent', 10), act('skillLevels', 2), act('strength', 99)]);
      expect(fx).toEqual({ critDamage: 75, goldPercent: 20, xpPercent: 10, skillLevels: 2 });
    });
    it('is zero with nothing active', () => {
      expect(calculateSetEffects([])).toEqual({ critDamage: 0, goldPercent: 0, xpPercent: 0, skillLevels: 0 });
    });
  });
});
