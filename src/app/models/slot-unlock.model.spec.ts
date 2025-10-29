import {
  isSlotUnlocked,
  getSlotUnlockLevel,
  getUnlockedSlots,
  getLockedSlots,
  getSlotsUnlockingAtLevel,
  SLOT_UNLOCK_LEVELS,
  ALL_SLOTS
} from './slot-unlock.model';

describe('SlotUnlockModel', () => {

  describe('SLOT_UNLOCK_LEVELS', () => {
    it('should define unlock levels for progression slots', () => {
      expect(SLOT_UNLOCK_LEVELS['Off Hand']).toBe(5);
      expect(SLOT_UNLOCK_LEVELS['Head']).toBe(10);
      expect(SLOT_UNLOCK_LEVELS['Chest']).toBe(15);
      expect(SLOT_UNLOCK_LEVELS['Legs']).toBe(20);
      expect(SLOT_UNLOCK_LEVELS['Feet']).toBe(25);
      expect(SLOT_UNLOCK_LEVELS['Hands']).toBe(30);
      expect(SLOT_UNLOCK_LEVELS['Finger']).toBe(35);
      expect(SLOT_UNLOCK_LEVELS['Neck']).toBe(45);
      expect(SLOT_UNLOCK_LEVELS['Trinket']).toBe(50);
    });

    it('should have level 1 for starting slots', () => {
      expect(SLOT_UNLOCK_LEVELS['Main Hand']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Shoulders']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Back']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Waist']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Wrists']).toBe(1);
    });
  });

  describe('isSlotUnlocked', () => {
    it('should return true for slots at or above required level', () => {
      expect(isSlotUnlocked('Off Hand', 5)).toBe(true);
      expect(isSlotUnlocked('Off Hand', 6)).toBe(true);
      expect(isSlotUnlocked('Head', 10)).toBe(true);
      expect(isSlotUnlocked('Trinket', 50)).toBe(true);
      expect(isSlotUnlocked('Trinket', 100)).toBe(true);
    });

    it('should return false for slots below required level', () => {
      expect(isSlotUnlocked('Off Hand', 4)).toBe(false);
      expect(isSlotUnlocked('Head', 9)).toBe(false);
      expect(isSlotUnlocked('Chest', 14)).toBe(false);
      expect(isSlotUnlocked('Trinket', 49)).toBe(false);
    });

    it('should return true for starting slots at level 1', () => {
      expect(isSlotUnlocked('Main Hand', 1)).toBe(true);
      expect(isSlotUnlocked('Shoulders', 1)).toBe(true);
      expect(isSlotUnlocked('Back', 1)).toBe(true);
      expect(isSlotUnlocked('Waist', 1)).toBe(true);
      expect(isSlotUnlocked('Wrists', 1)).toBe(true);
    });

    it('should handle undefined slots gracefully', () => {
      expect(isSlotUnlocked('NonexistentSlot', 1)).toBe(true);
    });

    it('should work at boundary levels', () => {
      // Exactly at unlock level
      expect(isSlotUnlocked('Off Hand', 5)).toBe(true);
      // One below
      expect(isSlotUnlocked('Off Hand', 4)).toBe(false);
      // One above
      expect(isSlotUnlocked('Off Hand', 6)).toBe(true);
    });
  });

  describe('getSlotUnlockLevel', () => {
    it('should return correct unlock levels', () => {
      expect(getSlotUnlockLevel('Off Hand')).toBe(5);
      expect(getSlotUnlockLevel('Head')).toBe(10);
      expect(getSlotUnlockLevel('Chest')).toBe(15);
      expect(getSlotUnlockLevel('Legs')).toBe(20);
      expect(getSlotUnlockLevel('Feet')).toBe(25);
      expect(getSlotUnlockLevel('Hands')).toBe(30);
      expect(getSlotUnlockLevel('Finger')).toBe(35);
      expect(getSlotUnlockLevel('Neck')).toBe(45);
      expect(getSlotUnlockLevel('Trinket')).toBe(50);
    });

    it('should return 1 for starting slots', () => {
      expect(getSlotUnlockLevel('Main Hand')).toBe(1);
      expect(getSlotUnlockLevel('Shoulders')).toBe(1);
    });

    it('should return 1 for undefined slots', () => {
      expect(getSlotUnlockLevel('NonexistentSlot')).toBe(1);
    });
  });

  describe('getUnlockedSlots', () => {
    it('should return only starting slots at level 1', () => {
      const unlocked = getUnlockedSlots(1);
      expect(unlocked).toContain('Main Hand');
      expect(unlocked).toContain('Shoulders');
      expect(unlocked).toContain('Back');
      expect(unlocked).toContain('Waist');
      expect(unlocked).toContain('Wrists');
      expect(unlocked).not.toContain('Off Hand');
      expect(unlocked).not.toContain('Head');
    });

    it('should include Off Hand at level 5', () => {
      const unlocked = getUnlockedSlots(5);
      expect(unlocked).toContain('Off Hand');
      expect(unlocked).not.toContain('Head');
    });

    it('should include Head at level 10', () => {
      const unlocked = getUnlockedSlots(10);
      expect(unlocked).toContain('Off Hand');
      expect(unlocked).toContain('Head');
      expect(unlocked).not.toContain('Chest');
    });

    it('should include all slots at level 50+', () => {
      const unlocked = getUnlockedSlots(50);
      expect(unlocked.length).toBe(ALL_SLOTS.length);

      // Verify all slots are present
      ALL_SLOTS.forEach(slot => {
        expect(unlocked).toContain(slot);
      });
    });

    it('should progressively unlock slots', () => {
      const level1 = getUnlockedSlots(1);
      const level10 = getUnlockedSlots(10);
      const level25 = getUnlockedSlots(25);

      expect(level10.length).toBeGreaterThan(level1.length);
      expect(level25.length).toBeGreaterThan(level10.length);
    });
  });

  describe('getLockedSlots', () => {
    it('should return most slots locked at level 1', () => {
      const locked = getLockedSlots(1);
      expect(locked).toContain('Off Hand');
      expect(locked).toContain('Head');
      expect(locked).toContain('Chest');
      expect(locked).toContain('Trinket');
      expect(locked).not.toContain('Main Hand');
      expect(locked).not.toContain('Shoulders');
    });

    it('should return empty array at level 50+', () => {
      const locked = getLockedSlots(50);
      expect(locked.length).toBe(0);
    });

    it('should decrease as level increases', () => {
      const level1 = getLockedSlots(1);
      const level10 = getLockedSlots(10);
      const level25 = getLockedSlots(25);

      expect(level10.length).toBeLessThan(level1.length);
      expect(level25.length).toBeLessThan(level10.length);
    });

    it('should be inverse of unlocked slots', () => {
      for (let level = 1; level <= 50; level += 5) {
        const unlocked = getUnlockedSlots(level);
        const locked = getLockedSlots(level);

        expect(unlocked.length + locked.length).toBe(ALL_SLOTS.length);

        // No overlap
        unlocked.forEach(slot => {
          expect(locked).not.toContain(slot);
        });
        locked.forEach(slot => {
          expect(unlocked).not.toContain(slot);
        });
      }
    });
  });

  describe('getSlotsUnlockingAtLevel', () => {
    it('should return Off Hand for level 5', () => {
      const slots = getSlotsUnlockingAtLevel(5);
      expect(slots).toContain('Off Hand');
      expect(slots.length).toBe(1);
    });

    it('should return Head for level 10', () => {
      const slots = getSlotsUnlockingAtLevel(10);
      expect(slots).toContain('Head');
      expect(slots.length).toBe(1);
    });

    it('should return multiple slots for level 1', () => {
      const slots = getSlotsUnlockingAtLevel(1);
      expect(slots).toContain('Main Hand');
      expect(slots).toContain('Shoulders');
      expect(slots).toContain('Back');
      expect(slots).toContain('Waist');
      expect(slots).toContain('Wrists');
      expect(slots.length).toBe(5);
    });

    it('should return empty array for levels with no unlocks', () => {
      const slots = getSlotsUnlockingAtLevel(7);
      expect(slots.length).toBe(0);
    });

    it('should cover all unlock milestones', () => {
      const unlockLevels = [1, 5, 10, 15, 20, 25, 30, 35, 45, 50];

      unlockLevels.forEach(level => {
        const slots = getSlotsUnlockingAtLevel(level);
        expect(slots.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Integration tests', () => {
    it('should have consistent unlock progression', () => {
      // Each level should have same or more slots than previous
      for (let level = 1; level < 50; level++) {
        const current = getUnlockedSlots(level);
        const next = getUnlockedSlots(level + 1);
        expect(next.length).toBeGreaterThanOrEqual(current.length);
      }
    });

    it('should never have overlapping unlock levels', () => {
      const slotsByLevel = new Map<string, number>();

      Object.entries(SLOT_UNLOCK_LEVELS).forEach(([slot, level]) => {
        slotsByLevel.set(slot, level);
      });

      // Each slot should appear exactly once
      const slots = Array.from(slotsByLevel.keys());
      const uniqueSlots = new Set(slots);
      expect(slots.length).toBe(uniqueSlots.size);
    });

    it('should unlock all slots by level 50', () => {
      const unlocked = getUnlockedSlots(50);
      const locked = getLockedSlots(50);

      expect(unlocked.length).toBe(ALL_SLOTS.length);
      expect(locked.length).toBe(0);
    });
  });
});

