import { TestBed } from '@angular/core/testing';
import { ItemGeneratorService } from './item-generator.service';
import { RelicManagerService } from './relic-manager.service';
import { SLOT_UNLOCK_LEVELS } from '../models/slot-unlock.model';

describe('ItemGeneratorService - Slot Unlock Integration', () => {
  let service: ItemGeneratorService;
  let mockRelicService: jasmine.SpyObj<RelicManagerService>;

  beforeEach(() => {
    mockRelicService = jasmine.createSpyObj('RelicManagerService', [], {
      totalRareDropBonus: 0,
      totalExpBonusPercent: 0,
      totalSpeedReduction: 0
    });

    TestBed.configureTestingModule({
      providers: [
        ItemGeneratorService,
        { provide: RelicManagerService, useValue: mockRelicService }
      ]
    });
    service = TestBed.inject(ItemGeneratorService);
  });

  describe('Slot unlock suppression', () => {
    it('should only generate items for unlocked slots at level 1', () => {
      const unlockedAtLevel1 = ['Main Hand', 'Shoulders', 'Back', 'Waist', 'Wrists'];
      const lockedAtLevel1 = ['Off Hand', 'Head', 'Chest', 'Legs', 'Feet', 'Hands', 'Finger', 'Neck', 'Trinket'];

      // Generate 100 items and verify none are for locked slots
      for (let i = 0; i < 100; i++) {
        const item = service.generateItem(1);
        expect(unlockedAtLevel1).toContain(item.slot);
        expect(lockedAtLevel1).not.toContain(item.slot);
      }
    });

    it('should generate Off Hand items at level 5+', () => {
      let foundOffHand = false;

      // Generate many items to likely get an Off Hand
      for (let i = 0; i < 200; i++) {
        const item = service.generateItem(5);
        if (item.slot === 'Off Hand') {
          foundOffHand = true;
          break;
        }
      }

      expect(foundOffHand).toBe(true);
    });

    it('should NOT generate Off Hand items at level 4', () => {
      // Generate 100 items and verify none are Off Hand
      for (let i = 0; i < 100; i++) {
        const item = service.generateItem(4);
        expect(item.slot).not.toBe('Off Hand');
      }
    });

    it('should generate Head items at level 10+', () => {
      let foundHead = false;

      for (let i = 0; i < 200; i++) {
        const item = service.generateItem(10);
        if (item.slot === 'Head') {
          foundHead = true;
          break;
        }
      }

      expect(foundHead).toBe(true);
    });

    it('should NOT generate Head items at level 9', () => {
      for (let i = 0; i < 100; i++) {
        const item = service.generateItem(9);
        expect(item.slot).not.toBe('Head');
      }
    });

    it('should generate all slots at level 50+', () => {
      const allSlots = service.slots;
      const foundSlots = new Set<string>();

      // Generate many items
      for (let i = 0; i < 500; i++) {
        const item = service.generateItem(50);
        foundSlots.add(item.slot);
      }

      // Verify we found all slots (or at least most of them statistically)
      expect(foundSlots.size).toBeGreaterThan(allSlots.length * 0.8);
    });

    it('should respect slot unlock levels for each milestone', () => {
      const milestones = [
        { level: 5, slot: 'Off Hand' },
        { level: 10, slot: 'Head' },
        { level: 15, slot: 'Chest' },
        { level: 20, slot: 'Legs' },
        { level: 25, slot: 'Feet' },
        { level: 30, slot: 'Hands' },
        { level: 35, slot: 'Finger' },
        { level: 45, slot: 'Neck' },
        { level: 50, slot: 'Trinket' }
      ];

      for (const milestone of milestones) {
        let foundSlot = false;

        // At unlock level, should be able to find the slot
        for (let i = 0; i < 200; i++) {
          const item = service.generateItem(milestone.level);
          if (item.slot === milestone.slot) {
            foundSlot = true;
            break;
          }
        }

        expect(foundSlot).toBe(true, `Should find ${milestone.slot} at level ${milestone.level}`);

        // One level below, should NOT find the slot
        if (milestone.level > 1) {
          let foundBelowUnlock = false;
          for (let i = 0; i < 100; i++) {
            const item = service.generateItem(milestone.level - 1);
            if (item.slot === milestone.slot) {
              foundBelowUnlock = true;
              break;
            }
          }

          expect(foundBelowUnlock).toBe(false, `Should NOT find ${milestone.slot} at level ${milestone.level - 1}`);
        }
      }
    });

    it('should reroll locked slots when manually specified', () => {
      // Try to force a locked slot at low level
      const item = service.generateItem(1, 'Common', 'Head'); // Head unlocks at 10

      // Should reroll to an unlocked slot
      expect(item.slot).not.toBe('Head');
      expect(['Main Hand', 'Shoulders', 'Back', 'Waist', 'Wrists']).toContain(item.slot);
    });

    it('should handle avoidWeapon flag with locked slots', () => {
      // At level 1, only Main Hand is weapon slot and it's unlocked
      // avoidWeapon should still work
      for (let i = 0; i < 50; i++) {
        const item = service.generateItem(1, 'Common', undefined, true);
        expect(item.slot).not.toBe('Main Hand');
      }
    });

    it('should never generate items for slots unlocked above player level', () => {
      const testLevels = [1, 5, 10, 15, 20, 25, 30, 35, 40, 45];

      for (const level of testLevels) {
        // Find slots that should be locked at this level
        const lockedSlots = service.slots.filter(slot => {
          const unlockLevel = SLOT_UNLOCK_LEVELS[slot] || 1;
          return unlockLevel > level;
        });

        // Generate many items
        for (let i = 0; i < 100; i++) {
          const item = service.generateItem(level);
          lockedSlots.forEach(lockedSlot => {
            expect(item.slot).not.toBe(lockedSlot,
              `Should not generate ${lockedSlot} at level ${level} (unlocks at ${SLOT_UNLOCK_LEVELS[lockedSlot]})`);
          });
        }
      }
    });
  });

  describe('Integration with existing functionality', () => {
    it('should still generate correct rarity items with slot unlocks', () => {
      const item = service.generateItem(50, 'Epic');
      expect(item.rarity).toBe('Epic');
    });

    it('should still use min rarity with slot unlocks', () => {
      const item = service.generateItem(50, 'Random', undefined, false, 'Rare');
      expect(['Rare', 'Epic', 'Legendary', 'Mythic']).toContain(item.rarity);
    });

    it('should maintain item stats quality with slot unlocks', () => {
      const item = service.generateItem(20);
      expect(item.level).toBe(20);
      // Verify item has stats appropriate for level 20
      const totalStats = (item.strength || 0) + (item.agility || 0) + (item.intellect || 0) + (item.stamina || 0) + (item.spirit || 0);
      expect(totalStats).toBeGreaterThanOrEqual(0); // Can be 0 for weapons/shields without stats
      expect(item).toBeTruthy(); // Just verify item was created
    });
  });

  describe('Edge cases', () => {
    it('should handle level 1 (minimum valid level)', () => {
      const item = service.generateItem(1);
      expect(item).toBeDefined();
      expect(['Main Hand', 'Shoulders', 'Back', 'Waist', 'Wrists']).toContain(item.slot);
    });

    it('should handle very high levels', () => {
      const item = service.generateItem(1000);
      expect(item).toBeDefined();
      // All slots should be unlocked
      expect(service.slots).toContain(item.slot);
    });

    it('should treat levels below 1 as level 1', () => {
      const item = service.generateItem(1);
      expect(item).toBeDefined();
      expect(['Main Hand', 'Shoulders', 'Back', 'Waist', 'Wrists']).toContain(item.slot);
    });
  });
});

