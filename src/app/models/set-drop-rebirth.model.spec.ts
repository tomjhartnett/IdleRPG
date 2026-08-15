import {
  canDropSetItem,
  getMaxSetItemsForLevel
} from './set-drop.model';

describe('Set Drop Model - Rebirth Compatible', () => {

  describe('getMaxSetItemsForLevel', () => {
    it('should return 0 for levels below 50', () => {
      expect(getMaxSetItemsForLevel(1)).toBe(0);
      expect(getMaxSetItemsForLevel(49)).toBe(0);
    });

  it('should return 1 at level 50-99', () => {
    expect(getMaxSetItemsForLevel(50)).toBe(1);
    expect(getMaxSetItemsForLevel(99)).toBe(1);
  });

  it('should return 2 at level 100-149', () => {
    expect(getMaxSetItemsForLevel(100)).toBe(2);
    expect(getMaxSetItemsForLevel(149)).toBe(2);
  });

  it('should return 3 at level 150-199', () => {
    expect(getMaxSetItemsForLevel(150)).toBe(3);
    expect(getMaxSetItemsForLevel(199)).toBe(3);
  });

  it('should return 6 at level 300-349', () => {
    expect(getMaxSetItemsForLevel(300)).toBe(6);
    expect(getMaxSetItemsForLevel(349)).toBe(6);
  });
  });

  describe('canDropSetItem - Rebirth Scenarios', () => {
    it('should allow drop at level 50 with 0 items (first playthrough)', () => {
      const result = canDropSetItem(50, 0);
      expect(result.canDrop).toBe(true);
    });

    it('should allow drop at level 50 with 0 items (after rebirth)', () => {
      // Player rebirths, loses all items, gets back to 50
      const result = canDropSetItem(50, 0);
      expect(result.canDrop).toBe(true);
    });

    it('should NOT allow second drop at level 50 if already have 1 item', () => {
      const result = canDropSetItem(50, 1);
      expect(result.canDrop).toBe(false);
      expect(result.reason).toContain('Already have 1/');
    });

    it('should allow drop at level 100 with 1 item', () => {
      const result = canDropSetItem(100, 1);
      expect(result.canDrop).toBe(true);
    });

    it('should NOT allow drop at level 100 if already have 2 items', () => {
      const result = canDropSetItem(100, 2);
      expect(result.canDrop).toBe(false);
    });

    it('should allow drop at level 150 with 0 items (after rebirth)', () => {
      // Player rebirths at level 150, has 0 items
      const result = canDropSetItem(150, 0);
      expect(result.canDrop).toBe(true);
    });

    it('should allow drop at level 150 with 2 items', () => {
      const result = canDropSetItem(150, 2);
      expect(result.canDrop).toBe(true);
    });

    it('should NOT allow drop at level 150 if already have 3 items', () => {
      const result = canDropSetItem(150, 3);
      expect(result.canDrop).toBe(false);
    });

    it('should allow multiple drops after rebirth', () => {
      // Player at level 150 after rebirth, has 0 items
      // Should be able to get 3 items total (50, 100, 150)
      expect(canDropSetItem(150, 0).canDrop).toBe(true);
      expect(canDropSetItem(150, 1).canDrop).toBe(true);
      expect(canDropSetItem(150, 2).canDrop).toBe(true);
      expect(canDropSetItem(150, 3).canDrop).toBe(false);
    });

    it('should cap at 6 items even at high level', () => {
      const result = canDropSetItem(350, 6);
      expect(result.canDrop).toBe(false);
      expect(result.reason).toContain('All set slots filled');
    });

    it('should handle level 49 with 0 items (not at boss level yet)', () => {
      // Player at 49 but max is 0, should allow when they hit 50
      const result = canDropSetItem(49, 0);
      expect(result.canDrop).toBe(false);
    });
  });

  describe('Real gameplay scenarios', () => {
    it('Scenario: Normal progression to 150', () => {
      // Level 50: 0 items → can drop (1st item)
      expect(canDropSetItem(50, 0).canDrop).toBe(true);

      // Level 100: 1 item → can drop (2nd item)
      expect(canDropSetItem(100, 1).canDrop).toBe(true);

      // Level 150: 2 items → can drop (3rd item)
      expect(canDropSetItem(150, 2).canDrop).toBe(true);
    });

    it('Scenario: Rebirth at level 100', () => {
      // Player had 2 items, rebirths, now level 50 with 0 items
      expect(canDropSetItem(50, 0).canDrop).toBe(true);

      // Gets 1st item, now at level 100
      expect(canDropSetItem(100, 1).canDrop).toBe(true);
    });

    it('Scenario: Grinding at level 50', () => {
      // Player stays at 50, kills boss multiple times
      expect(canDropSetItem(50, 0).canDrop).toBe(true); // 1st kill
      expect(canDropSetItem(50, 1).canDrop).toBe(false); // 2nd kill - already have 1/1
    });

    it('Scenario: Late game at 150', () => {
      // Player at 150 with 2 items (from 50, 100)
      // Max for 150 is 3, so can still drop
      expect(canDropSetItem(150, 2).canDrop).toBe(true);
      expect(canDropSetItem(150, 3).canDrop).toBe(false);
    });
  });
});

