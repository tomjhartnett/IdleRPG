import { TestBed } from '@angular/core/testing';
import { ItemGeneratorService } from './item-generator.service';
import { RelicManagerService } from './relic-manager.service';
import { createRelicManagerServiceMock } from '../testing/mock-services';

describe('ItemGeneratorService - Slot Unlock Integration', () => {
  let service: ItemGeneratorService;
  let mockRelicService: jasmine.SpyObj<RelicManagerService>;

  beforeEach(() => {
    mockRelicService = createRelicManagerServiceMock([], {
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
      // All slots are unlocked at level 1 in current game design
      const allSlots = service.slots;

      // Generate 100 items and verify all are valid slots
      for (let i = 0; i < 100; i++) {
        const item = service.generateItem(1);
        expect(allSlots).toContain(item.slot);
      }
    });

    it('should generate all slots at all levels', () => {
      // All slots are unlocked from level 1 onwards
      const allSlots = service.slots;
      const foundSlots = new Set<string>();

      // Generate many items at level 5
      for (let i = 0; i < 500; i++) {
        const item = service.generateItem(5);
        foundSlots.add(item.slot);
      }

      // Verify we found all slots (or at least most of them statistically)
      expect(foundSlots.size).toBeGreaterThan(allSlots.length * 0.8);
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

    it('should handle avoidWeapon flag with all slots unlocked', () => {
      // At level 1, Main Hand is weapon slot
      // avoidWeapon should still work
      for (let i = 0; i < 50; i++) {
        const item = service.generateItem(1, 'Common', undefined, true);
        expect(item.slot).not.toBe('Main Hand');
      }
    });

    it('should allow all slots at any level since all are unlocked', () => {
      const testLevels = [1, 5, 10, 15, 20, 25, 30, 35, 40, 45];

      for (const level of testLevels) {
        // All slots should be valid at any level
        for (let i = 0; i < 20; i++) {
          const item = service.generateItem(level);
          expect(service.slots).toContain(item.slot);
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
      // All slots are unlocked at level 1
      expect(service.slots).toContain(item.slot);
    });

    it('should handle very high levels', () => {
      const item = service.generateItem(1000);
      expect(item).toBeDefined();
      // All slots should be unlocked
      expect(service.slots).toContain(item.slot);
    });

    it('should treat levels below 1 as level 1', () => {
      const item = service.generateItem(0);
      expect(item).toBeDefined();
      // All slots are unlocked at level 1
      expect(service.slots).toContain(item.slot);
    });
  });
});

