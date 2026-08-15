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

describe('SlotUnlockModel', () => {
  describe('SLOT_UNLOCK_LEVELS', () => {
    it('should define unlock levels for progression slots', () => {
      // All slots now unlock at level 1
      expect(SLOT_UNLOCK_LEVELS['Off Hand']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Head']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Chest']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Legs']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Feet']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Hands']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Finger']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Neck']).toBe(1);
      expect(SLOT_UNLOCK_LEVELS['Trinket']).toBe(1);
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
      expect(isSlotUnlocked('Off Hand', 1)).toBe(true);
      expect(isSlotUnlocked('Off Hand', 6)).toBe(true);
      expect(isSlotUnlocked('Head', 10)).toBe(true);
      expect(isSlotUnlocked('Trinket', 50)).toBe(true);
      expect(isSlotUnlocked('Trinket', 100)).toBe(true);
    });

    it('should return false for slots below required level', () => {
      // All slots unlock at 1, so only level 0 would be false
      expect(isSlotUnlocked('Off Hand', 0)).toBe(false);
      expect(isSlotUnlocked('Head', 0)).toBe(false);
      expect(isSlotUnlocked('Chest', 0)).toBe(false);
      expect(isSlotUnlocked('Trinket', 0)).toBe(false);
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
      // All unlock at level 1
      expect(isSlotUnlocked('Off Hand', 1)).toBe(true);
      // One below
      expect(isSlotUnlocked('Off Hand', 0)).toBe(false);
      // One above
      expect(isSlotUnlocked('Off Hand', 2)).toBe(true);
    });
  });

  describe('getSlotUnlockLevel', () => {
    it('should return correct unlock levels', () => {
      // All slots unlock at level 1
      expect(getSlotUnlockLevel('Off Hand')).toBe(1);
      expect(getSlotUnlockLevel('Head')).toBe(1);
      expect(getSlotUnlockLevel('Chest')).toBe(1);
      expect(getSlotUnlockLevel('Legs')).toBe(1);
      expect(getSlotUnlockLevel('Feet')).toBe(1);
      expect(getSlotUnlockLevel('Hands')).toBe(1);
      expect(getSlotUnlockLevel('Finger')).toBe(1);
      expect(getSlotUnlockLevel('Neck')).toBe(1);
      expect(getSlotUnlockLevel('Trinket')).toBe(1);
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
    it('should return all slots at level 1', () => {
      const unlocked = getUnlockedSlots(1);
      expect(unlocked.length).toBe(ALL_SLOTS.length);
      expect(unlocked).toContain('Main Hand');
      expect(unlocked).toContain('Off Hand');
      expect(unlocked).toContain('Head');
      expect(unlocked).toContain('Chest');
      expect(unlocked).toContain('Legs');
      expect(unlocked).toContain('Feet');
      expect(unlocked).toContain('Hands');
      expect(unlocked).toContain('Finger');
      expect(unlocked).toContain('Neck');
      expect(unlocked).toContain('Trinket');
    });

    it('should include all slots at any level', () => {
      const unlocked5 = getUnlockedSlots(5);
      const unlocked10 = getUnlockedSlots(10);
      const unlocked50 = getUnlockedSlots(50);

      expect(unlocked5.length).toBe(ALL_SLOTS.length);
      expect(unlocked10.length).toBe(ALL_SLOTS.length);
      expect(unlocked50.length).toBe(ALL_SLOTS.length);

      // Verify all slots are present
      ALL_SLOTS.forEach(slot => {
        expect(unlocked50).toContain(slot);
      });
    });

    it('should maintain all slots unlocked at all levels', () => {
      const level1 = getUnlockedSlots(1);
      const level10 = getUnlockedSlots(10);
      const level25 = getUnlockedSlots(25);

      expect(level1.length).toBe(level10.length);
      expect(level10.length).toBe(level25.length);
    });
    });
  });

  describe('getLockedSlots', () => {
    it('should return no locked slots at level 1', () => {
      const locked = getLockedSlots(1);
      expect(locked.length).toBe(0);
    });

    it('should return empty array at all levels', () => {
      expect(getLockedSlots(1).length).toBe(0);
      expect(getLockedSlots(10).length).toBe(0);
      expect(getLockedSlots(50).length).toBe(0);
    });

    it('should remain empty as level increases', () => {
      const level1 = getLockedSlots(1);
      const level10 = getLockedSlots(10);
      const level25 = getLockedSlots(25);

      expect(level1.length).toBe(0);
      expect(level10.length).toBe(0);
      expect(level25.length).toBe(0);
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
    it('should return no slots for level 5 (already unlocked at 1)', () => {
      const slots = getSlotsUnlockingAtLevel(5);
      expect(slots.length).toBe(0);
    });

    it('should return no slots for level 10 (already unlocked at 1)', () => {
      const slots = getSlotsUnlockingAtLevel(10);
      expect(slots.length).toBe(0);
    });

    it('should return all slots for level 1', () => {
      const slots = getSlotsUnlockingAtLevel(1);
      expect(slots.length).toBe(ALL_SLOTS.length);
      expect(slots).toContain('Main Hand');
      expect(slots).toContain('Off Hand');
      expect(slots).toContain('Head');
      expect(slots).toContain('Chest');
      ALL_SLOTS.forEach(slot => {
        expect(slots).toContain(slot);
      });
    });

    it('should return empty array for levels with no unlocks', () => {
      expect(getSlotsUnlockingAtLevel(7).length).toBe(0);
      expect(getSlotsUnlockingAtLevel(10).length).toBe(0);
      expect(getSlotsUnlockingAtLevel(50).length).toBe(0);
    });

    it('should only have unlocks at level 1', () => {
      const unlockLevels = [1, 5, 10, 15, 20, 25, 30, 35, 45, 50];

      unlockLevels.forEach(level => {
        const slots = getSlotsUnlockingAtLevel(level);
        if (level === 1) {
          expect(slots.length).toBe(ALL_SLOTS.length);
        } else {
          expect(slots.length).toBe(0);
        }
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

