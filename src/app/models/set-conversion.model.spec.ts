import {
  SetConversion,
  ConversionResult,
  WeeklyTokens,
  canConvertItem,
  getConversionCost,
  convertItemToSet,
  getCurrentWeek,
  isNewWeek,
  updateWeeklyTokens,
  awardSetTokens,
  getRemainingWeeklyTokens,
  canConvertBatch,
  convertBatch,
  estimateWeeklyTokenIncome,
  calculateConversionEfficiency,
  recommendConversions,
  WEEKLY_TOKEN_CAP,
  SET_CONVERSION_COSTS
} from './set-conversion.model';

describe('Set Conversion Model', () => {

  describe('SET_CONVERSION_COSTS', () => {
    it('should have costs for all tiers', () => {
      expect(SET_CONVERSION_COSTS['Common']).toBe(1);
      expect(SET_CONVERSION_COSTS['Uncommon']).toBe(2);
      expect(SET_CONVERSION_COSTS['Rare']).toBe(5);
      expect(SET_CONVERSION_COSTS['Epic']).toBe(10);
      expect(SET_CONVERSION_COSTS['Legendary']).toBe(25);
      expect(SET_CONVERSION_COSTS['Mythic']).toBe(100);
    });

    it('should scale costs with rarity', () => {
      expect(SET_CONVERSION_COSTS['Uncommon']).toBeGreaterThan(SET_CONVERSION_COSTS['Common']);
      expect(SET_CONVERSION_COSTS['Rare']).toBeGreaterThan(SET_CONVERSION_COSTS['Uncommon']);
      expect(SET_CONVERSION_COSTS['Epic']).toBeGreaterThan(SET_CONVERSION_COSTS['Rare']);
      expect(SET_CONVERSION_COSTS['Legendary']).toBeGreaterThan(SET_CONVERSION_COSTS['Epic']);
      expect(SET_CONVERSION_COSTS['Mythic']).toBeGreaterThan(SET_CONVERSION_COSTS['Legendary']);
    });
  });

  describe('WEEKLY_TOKEN_CAP', () => {
    it('should be 50', () => {
      expect(WEEKLY_TOKEN_CAP).toBe(50);
    });
  });

  describe('canConvertItem', () => {
    it('should allow valid conversion', () => {
      const conversion: SetConversion = {
        sourceItem: { slot: 'Head', tier: 'Epic' },
        targetSetId: 'berserker_rage',
        cost: 10
      };

      const result = canConvertItem(conversion, 20, ['Head', 'Chest', 'Legs']);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject when slot not in target set', () => {
      const conversion: SetConversion = {
        sourceItem: { slot: 'Trinket', tier: 'Epic' },
        targetSetId: 'berserker_rage',
        cost: 10
      };

      const result = canConvertItem(conversion, 20, ['Head', 'Chest', 'Legs']);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('does not have');
    });

    it('should reject when not enough tokens', () => {
      const conversion: SetConversion = {
        sourceItem: { slot: 'Head', tier: 'Epic' },
        targetSetId: 'berserker_rage',
        cost: 10
      };

      const result = canConvertItem(conversion, 5, ['Head', 'Chest', 'Legs']);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Not enough tokens');
    });

    it('should reject when already target set', () => {
      const conversion: SetConversion = {
        sourceItem: { slot: 'Head', tier: 'Epic', currentSetId: 'berserker_rage' },
        targetSetId: 'berserker_rage',
        cost: 10
      };

      const result = canConvertItem(conversion, 20, ['Head', 'Chest', 'Legs']);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('already part of');
    });

    it('should allow conversion from one set to another', () => {
      const conversion: SetConversion = {
        sourceItem: { slot: 'Head', tier: 'Epic', currentSetId: 'shadow_dance' },
        targetSetId: 'berserker_rage',
        cost: 10
      };

      const result = canConvertItem(conversion, 20, ['Head', 'Chest', 'Legs']);
      expect(result.valid).toBe(true);
    });
  });

  describe('getConversionCost', () => {
    it('should return correct cost for Epic', () => {
      expect(getConversionCost('Epic')).toBe(10);
    });

    it('should return correct cost for Legendary', () => {
      expect(getConversionCost('Legendary')).toBe(25);
    });

    it('should return 0 for unknown tier', () => {
      expect(getConversionCost('Unknown')).toBe(0);
    });
  });

  describe('convertItemToSet', () => {
    it('should successfully convert valid item', () => {
      const conversion: SetConversion = {
        sourceItem: { slot: 'Head', tier: 'Epic' },
        targetSetId: 'berserker_rage',
        cost: 10
      };

      const result = convertItemToSet(conversion, 20, ['Head', 'Chest', 'Legs']);

      expect(result.success).toBe(true);
      expect(result.newSetId).toBe('berserker_rage');
      expect(result.tokensSpent).toBe(10);
      expect(result.error).toBeUndefined();
    });

    it('should fail when validation fails', () => {
      const conversion: SetConversion = {
        sourceItem: { slot: 'Trinket', tier: 'Epic' },
        targetSetId: 'berserker_rage',
        cost: 10
      };

      const result = convertItemToSet(conversion, 20, ['Head', 'Chest']);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.newSetId).toBeUndefined();
    });

    it('should use correct cost for tier', () => {
      const conversion: SetConversion = {
        sourceItem: { slot: 'Head', tier: 'Legendary' },
        targetSetId: 'test_set',
        cost: 25
      };

      const result = convertItemToSet(conversion, 50, ['Head']);
      expect(result.tokensSpent).toBe(25);
    });
  });

  describe('getCurrentWeek', () => {
    it('should return a number', () => {
      const week = getCurrentWeek();
      expect(typeof week).toBe('number');
      expect(week).toBeGreaterThanOrEqual(0);
    });

    it('should be consistent within same day', () => {
      const week1 = getCurrentWeek();
      const week2 = getCurrentWeek();
      expect(week1).toBe(week2);
    });
  });

  describe('isNewWeek', () => {
    it('should return false for current week', () => {
      const currentWeek = getCurrentWeek();
      expect(isNewWeek(currentWeek)).toBe(false);
    });

    it('should return true for old week', () => {
      const oldWeek = getCurrentWeek() - 1;
      expect(isNewWeek(oldWeek)).toBe(true);
    });
  });

  describe('updateWeeklyTokens', () => {
    it('should reset when new week', () => {
      const current: WeeklyTokens = {
        weekStart: Date.now() - (7 * 24 * 60 * 60 * 1000),
        tokensEarned: 30,
        weekNumber: getCurrentWeek() - 1
      };

      const updated = updateWeeklyTokens(current);
      expect(updated.tokensEarned).toBe(0);
      expect(updated.weekNumber).toBe(getCurrentWeek());
    });

    it('should not reset in same week', () => {
      const current: WeeklyTokens = {
        weekStart: Date.now(),
        tokensEarned: 30,
        weekNumber: getCurrentWeek()
      };

      const updated = updateWeeklyTokens(current);
      expect(updated.tokensEarned).toBe(30);
      expect(updated.weekNumber).toBe(getCurrentWeek());
    });
  });

  describe('awardSetTokens', () => {
    it('should award tokens when under cap', () => {
      const tracking: WeeklyTokens = {
        weekStart: Date.now(),
        tokensEarned: 10,
        weekNumber: getCurrentWeek()
      };

      const result = awardSetTokens(5, 20, tracking);

      expect(result.awarded).toBe(5);
      expect(result.newTotal).toBe(25);
      expect(result.weeklyEarned).toBe(15);
      expect(result.capped).toBe(false);
    });

    it('should cap at weekly limit', () => {
      const tracking: WeeklyTokens = {
        weekStart: Date.now(),
        tokensEarned: 48,
        weekNumber: getCurrentWeek()
      };

      const result = awardSetTokens(5, 100, tracking);

      expect(result.awarded).toBe(2); // Only 2 more to reach cap of 50
      expect(result.weeklyEarned).toBe(50);
      expect(result.capped).toBe(true);
    });

    it('should award nothing when at cap', () => {
      const tracking: WeeklyTokens = {
        weekStart: Date.now(),
        tokensEarned: 50,
        weekNumber: getCurrentWeek()
      };

      const result = awardSetTokens(10, 100, tracking);

      expect(result.awarded).toBe(0);
      expect(result.capped).toBe(true);
    });

    it('should reset and award on new week', () => {
      const tracking: WeeklyTokens = {
        weekStart: Date.now() - (8 * 24 * 60 * 60 * 1000),
        tokensEarned: 50, // Was at cap last week
        weekNumber: getCurrentWeek() - 1
      };

      const result = awardSetTokens(10, 100, tracking);

      expect(result.awarded).toBe(10); // Can earn again
      expect(result.weeklyEarned).toBe(10);
      expect(result.capped).toBe(false);
    });
  });

  describe('getRemainingWeeklyTokens', () => {
    it('should return remaining tokens', () => {
      const tracking: WeeklyTokens = {
        weekStart: Date.now(),
        tokensEarned: 30,
        weekNumber: getCurrentWeek()
      };

      const remaining = getRemainingWeeklyTokens(tracking);
      expect(remaining).toBe(20);
    });

    it('should return 0 when at cap', () => {
      const tracking: WeeklyTokens = {
        weekStart: Date.now(),
        tokensEarned: 50,
        weekNumber: getCurrentWeek()
      };

      const remaining = getRemainingWeeklyTokens(tracking);
      expect(remaining).toBe(0);
    });

    it('should return full cap on new week', () => {
      const tracking: WeeklyTokens = {
        weekStart: Date.now() - (8 * 24 * 60 * 60 * 1000),
        tokensEarned: 50,
        weekNumber: getCurrentWeek() - 1
      };

      const remaining = getRemainingWeeklyTokens(tracking);
      expect(remaining).toBe(50);
    });
  });

  describe('canConvertBatch', () => {
    it('should validate batch with enough tokens', () => {
      const conversions: SetConversion[] = [
        { sourceItem: { slot: 'Head', tier: 'Epic' }, targetSetId: 'set1', cost: 10 },
        { sourceItem: { slot: 'Chest', tier: 'Epic' }, targetSetId: 'set1', cost: 10 }
      ];

      const result = canConvertBatch(conversions, 30);
      expect(result.valid).toBe(true);
      expect(result.totalCost).toBe(20);
    });

    it('should reject batch without enough tokens', () => {
      const conversions: SetConversion[] = [
        { sourceItem: { slot: 'Head', tier: 'Legendary' }, targetSetId: 'set1', cost: 25 },
        { sourceItem: { slot: 'Chest', tier: 'Legendary' }, targetSetId: 'set1', cost: 25 }
      ];

      const result = canConvertBatch(conversions, 40);
      expect(result.valid).toBe(false);
      expect(result.totalCost).toBe(50);
      expect(result.error).toContain('Not enough tokens');
    });

    it('should handle empty batch', () => {
      const result = canConvertBatch([], 100);
      expect(result.valid).toBe(true);
      expect(result.totalCost).toBe(0);
    });

    it('should calculate cost for mixed tiers', () => {
      const conversions: SetConversion[] = [
        { sourceItem: { slot: 'Head', tier: 'Rare' }, targetSetId: 'set1', cost: 5 },
        { sourceItem: { slot: 'Chest', tier: 'Epic' }, targetSetId: 'set1', cost: 10 },
        { sourceItem: { slot: 'Legs', tier: 'Legendary' }, targetSetId: 'set1', cost: 25 }
      ];

      const result = canConvertBatch(conversions, 50);
      expect(result.valid).toBe(true);
      expect(result.totalCost).toBe(40); // 5 + 10 + 25
    });
  });

  describe('convertBatch', () => {
    it('should convert all valid items', () => {
      const conversions: SetConversion[] = [
        { sourceItem: { slot: 'Head', tier: 'Epic' }, targetSetId: 'set1', cost: 10 },
        { sourceItem: { slot: 'Chest', tier: 'Epic' }, targetSetId: 'set1', cost: 10 }
      ];

      const setSlots = new Map([['set1', ['Head', 'Chest', 'Legs']]]);

      const result = convertBatch(conversions, 30, setSlots);

      expect(result.successful).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.totalCost).toBe(20);
    });

    it('should handle partial failures', () => {
      const conversions: SetConversion[] = [
        { sourceItem: { slot: 'Head', tier: 'Epic' }, targetSetId: 'set1', cost: 10 },
        { sourceItem: { slot: 'Trinket', tier: 'Epic' }, targetSetId: 'set1', cost: 10 } // Invalid slot
      ];

      const setSlots = new Map([['set1', ['Head', 'Chest']]]);

      const result = convertBatch(conversions, 30, setSlots);

      expect(result.successful).toBe(1);
      expect(result.failed).toBe(1);
      expect(result.totalCost).toBe(10);
    });

    it('should stop when running out of tokens', () => {
      const conversions: SetConversion[] = [
        { sourceItem: { slot: 'Head', tier: 'Epic' }, targetSetId: 'set1', cost: 10 },
        { sourceItem: { slot: 'Chest', tier: 'Epic' }, targetSetId: 'set1', cost: 10 },
        { sourceItem: { slot: 'Legs', tier: 'Epic' }, targetSetId: 'set1', cost: 10 }
      ];

      const setSlots = new Map([['set1', ['Head', 'Chest', 'Legs']]]);

      const result = convertBatch(conversions, 15, setSlots);

      expect(result.successful).toBe(1);
      expect(result.failed).toBe(2);
    });
  });

  describe('estimateWeeklyTokenIncome', () => {
    it('should calculate income from undefeated bosses', () => {
      const defeated: number[] = [];
      const canDefeat = [true, true, false, false];

      const income = estimateWeeklyTokenIncome(defeated, canDefeat);
      expect(income).toBe(3); // Boss 1 (1) + Boss 2 (2)
    });

    it('should exclude already defeated bosses', () => {
      const defeated = [5];
      const canDefeat = [true, true, false, false];

      const income = estimateWeeklyTokenIncome(defeated, canDefeat);
      expect(income).toBe(2); // Only Boss 2
    });

    it('should return 0 when all defeated', () => {
      const defeated = [5, 10, 25, 50];
      const canDefeat = [true, true, true, true];

      const income = estimateWeeklyTokenIncome(defeated, canDefeat);
      expect(income).toBe(0);
    });
  });

  describe('calculateConversionEfficiency', () => {
    it('should calculate slots needed', () => {
      const result = calculateConversionEfficiency(6, 2, 'Epic');
      expect(result.slotsNeeded).toBe(4);
    });

    it('should calculate total cost', () => {
      const result = calculateConversionEfficiency(6, 2, 'Epic');
      expect(result.totalCost).toBe(40); // 4 slots * 10 tokens
    });

    it('should calculate efficiency', () => {
      const result = calculateConversionEfficiency(6, 2, 'Epic');
      expect(result.efficiency).toBe(0.1); // 4 pieces / 40 tokens
    });

    it('should handle full set', () => {
      const result = calculateConversionEfficiency(6, 6, 'Epic');
      expect(result.slotsNeeded).toBe(0);
      expect(result.totalCost).toBe(0);
      expect(result.efficiency).toBe(0);
    });
  });

  describe('recommendConversions', () => {
    it('should recommend high priority for 2-piece breakpoint', () => {
      const items = [
        { slot: 'Head', setId: 'target', tier: 'Epic' },
        { slot: 'Chest', setId: 'other', tier: 'Epic' }
      ];

      const recommendations = recommendConversions(
        items,
        'target',
        ['Head', 'Chest', 'Legs'],
        50
      );

      expect(recommendations.length).toBe(1);
      expect(recommendations[0].priority).toBe('high'); // Going from 1→2 pieces
    });

    it('should skip already target set items', () => {
      const items = [
        { slot: 'Head', setId: 'target', tier: 'Epic' },
        { slot: 'Chest', setId: 'target', tier: 'Epic' }
      ];

      const recommendations = recommendConversions(
        items,
        'target',
        ['Head', 'Chest'],
        50
      );

      expect(recommendations.length).toBe(0);
    });

    it('should skip items not in target set slots', () => {
      const items = [
        { slot: 'Head', setId: 'other', tier: 'Epic' },
        { slot: 'Trinket', setId: 'other', tier: 'Epic' }
      ];

      const recommendations = recommendConversions(
        items,
        'target',
        ['Head', 'Chest'],
        50
      );

      expect(recommendations.length).toBe(1);
      expect(recommendations[0].slot).toBe('Head');
    });

    it('should sort by priority then cost', () => {
      const items = [
        { slot: 'Head', setId: 'target', tier: 'Epic' }, // In set
        { slot: 'Chest', tier: 'Legendary' }, // High cost, medium priority
        { slot: 'Legs', tier: 'Rare' }, // Low cost, medium priority
        { slot: 'Hands', setId: 'target', tier: 'Epic' }, // In set
        { slot: 'Feet', setId: 'target', tier: 'Epic' } // In set (3 pieces total)
      ];

      const recommendations = recommendConversions(
        items,
        'target',
        ['Head', 'Chest', 'Legs', 'Hands', 'Feet'],
        100
      );

      // Should recommend Legs first (cheaper, same priority as Chest)
      expect(recommendations[0].slot).toBe('Legs');
      expect(recommendations[0].priority).toBe('high'); // Going from 3→4 pieces
    });
  });

  describe('Edge cases', () => {
    it('should handle zero tokens', () => {
      const conversion: SetConversion = {
        sourceItem: { slot: 'Head', tier: 'Epic' },
        targetSetId: 'set1',
        cost: 10
      };

      const result = canConvertItem(conversion, 0, ['Head']);
      expect(result.valid).toBe(false);
    });

    it('should handle empty target slots', () => {
      const conversion: SetConversion = {
        sourceItem: { slot: 'Head', tier: 'Epic' },
        targetSetId: 'set1',
        cost: 10
      };

      const result = canConvertItem(conversion, 50, []);
      expect(result.valid).toBe(false);
    });

    it('should handle very high token amounts', () => {
      const tracking: WeeklyTokens = {
        weekStart: Date.now(),
        tokensEarned: 0,
        weekNumber: getCurrentWeek()
      };

      const result = awardSetTokens(1000, 5000, tracking);
      expect(result.awarded).toBe(50); // Capped at weekly limit
    });
  });
});

