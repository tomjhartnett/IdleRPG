import {
  canDropSetItem,
  getMaxSetItemsForLevel
} from './set-drop.model';

describe('Set Drop Model - Rebirth Compatible', () => {

  describe('getMaxSetItemsForLevel', () => {
    it('should return 0 for levels below 25', () => {
      expect(getMaxSetItemsForLevel(1)).toBe(0);
      expect(getMaxSetItemsForLevel(24)).toBe(0);
    });

    it('should return 1 at level 25-49', () => {
      expect(getMaxSetItemsForLevel(25)).toBe(1);
      expect(getMaxSetItemsForLevel(49)).toBe(1);
    });

    it('should return 2 at level 50-74', () => {
      expect(getMaxSetItemsForLevel(50)).toBe(2);
      expect(getMaxSetItemsForLevel(74)).toBe(2);
    });

    it('should return 3 at level 75-99', () => {
      expect(getMaxSetItemsForLevel(75)).toBe(3);
      expect(getMaxSetItemsForLevel(99)).toBe(3);
    });

    it('should return 6 at level 150-174', () => {
      expect(getMaxSetItemsForLevel(150)).toBe(6);
      expect(getMaxSetItemsForLevel(174)).toBe(6);
    });
  });

  describe('canDropSetItem - Rebirth Scenarios', () => {
    it('should allow drop at level 25 with 0 items (first playthrough)', () => {
      const result = canDropSetItem(25, 0);
      expect(result.canDrop).toBe(true);
    });

    it('should allow drop at level 25 with 0 items (after rebirth)', () => {
      // Player rebirths, loses all items, gets back to 25
      const result = canDropSetItem(25, 0);
      expect(result.canDrop).toBe(true);
    });

    it('should NOT allow second drop at level 25 if already have 1 item', () => {
      const result = canDropSetItem(25, 1);
      expect(result.canDrop).toBe(false);
      expect(result.reason).toContain('Already have 1/1');
    });

    it('should allow drop at level 50 with 1 item', () => {
      const result = canDropSetItem(50, 1);
      expect(result.canDrop).toBe(true);
    });

    it('should NOT allow drop at level 50 if already have 2 items', () => {
      const result = canDropSetItem(50, 2);
      expect(result.canDrop).toBe(false);
    });

    it('should allow drop at level 75 with 0 items (after rebirth)', () => {
      // Player rebirths at level 75, has 0 items
      const result = canDropSetItem(75, 0);
      expect(result.canDrop).toBe(true);
    });

    it('should allow drop at level 75 with 2 items', () => {
      const result = canDropSetItem(75, 2);
      expect(result.canDrop).toBe(true);
    });

    it('should NOT allow drop at level 75 if already have 3 items', () => {
      const result = canDropSetItem(75, 3);
      expect(result.canDrop).toBe(false);
    });

    it('should allow multiple drops after rebirth', () => {
      // Player at level 100 after rebirth, has 0 items
      // Should be able to get 4 items total (25, 50, 75, 100)
      expect(canDropSetItem(100, 0).canDrop).toBe(true);
      expect(canDropSetItem(100, 1).canDrop).toBe(true);
      expect(canDropSetItem(100, 2).canDrop).toBe(true);
      expect(canDropSetItem(100, 3).canDrop).toBe(true);
      expect(canDropSetItem(100, 4).canDrop).toBe(false);
    });

    it('should cap at 6 items even at high level', () => {
      const result = canDropSetItem(200, 6);
      expect(result.canDrop).toBe(false);
      expect(result.reason).toContain('All set slots filled');
    });

    it('should handle level 49 with 0 items (not at boss level yet)', () => {
      // Player at 49 but max is 1, should allow when they hit 50
      const result = canDropSetItem(49, 0);
      expect(result.canDrop).toBe(true);
    });
  });

  describe('Real gameplay scenarios', () => {
    it('Scenario: Normal progression to 75', () => {
      // Level 25: 0 items → can drop (1st item)
      expect(canDropSetItem(25, 0).canDrop).toBe(true);

      // Level 50: 1 item → can drop (2nd item)
      expect(canDropSetItem(50, 1).canDrop).toBe(true);

      // Level 75: 2 items → can drop (3rd item)
      expect(canDropSetItem(75, 2).canDrop).toBe(true);
    });

    it('Scenario: Rebirth at level 50', () => {
      // Player had 2 items, rebirths, now level 25 with 0 items
      expect(canDropSetItem(25, 0).canDrop).toBe(true);

      // Gets 1st item, now at level 50
      expect(canDropSetItem(50, 1).canDrop).toBe(true);
    });

    it('Scenario: Grinding at level 25', () => {
      // Player stays at 25, kills boss multiple times
      expect(canDropSetItem(25, 0).canDrop).toBe(true); // 1st kill
      expect(canDropSetItem(25, 1).canDrop).toBe(false); // 2nd kill - already have 1
    });

    it('Scenario: Late game at 150', () => {
      // Player at 150 with 3 items (from 75, 100, 125)
      // Max for 150 is 6, so can still drop
      expect(canDropSetItem(150, 3).canDrop).toBe(true);
      expect(canDropSetItem(150, 4).canDrop).toBe(true);
      expect(canDropSetItem(150, 5).canDrop).toBe(true);
      expect(canDropSetItem(150, 6).canDrop).toBe(false); // Full
    });
  });
});

