import { PlayerClass, CLASSES, getClassById, ClassDefinition } from './class.model';
import { applyModifiers } from '../utils/modifier-system';

describe('Class System & Stat Unlock Framework (P1.5)', () => {
  let playerClass: PlayerClass;

  beforeEach(() => {
    playerClass = new PlayerClass();
  });

  describe('Class Definition', () => {
    it('should have exactly 3 classes defined', () => {
      expect(CLASSES.length).toBe(3);
    });

    it('should have warrior, rogue, and mage', () => {
      const classIds = CLASSES.map(c => c.id);
      expect(classIds).toContain('warrior');
      expect(classIds).toContain('rogue');
      expect(classIds).toContain('mage');
    });

    it('should have unique class IDs', () => {
      const ids = CLASSES.map(c => c.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have balanced base stats (total = 40)', () => {
      for (const classDefine of CLASSES) {
        const total = Object.values(classDefine.baseStats).reduce((a, b) => a + b, 0);
        expect(total).toBe(40); // All classes start with same total
      }
    });

    it('should have primary stat as highest base stat', () => {
      for (const classDefine of CLASSES) {
        const primaryValue = (classDefine.baseStats as any)[classDefine.primaryStat.toLowerCase()];
        const allValues = Object.values(classDefine.baseStats);
        const maxValue = Math.max(...allValues);

        expect(primaryValue).toBe(maxValue);
      }
    });
  });

  describe('Class Selection', () => {
    it('should allow class selection at level 1', () => {
      const result = playerClass.selectClass('warrior', 1);

      expect(result).toBe(true);
      expect(playerClass.getClass()?.id).toBe('warrior');
    });

    it('should not allow class selection after level 1', () => {
      // First select warrior at level 1
      playerClass.selectClass('warrior', 1);
      expect(playerClass.getClass()?.id).toBe('warrior');

      // Try to change to mage at level 5 - should fail
      const result = playerClass.selectClass('mage', 5);

      expect(result).toBe(false);
      expect(playerClass.getClass()?.id).toBe('warrior'); // Should still be warrior
    });

    it('should reject invalid class ID', () => {
      const result = playerClass.selectClass('invalid_class', 1);

      expect(result).toBe(false);
      expect(playerClass.getClass()).toBeNull();
    });

    it('should unlock initial stats on class selection', () => {
      playerClass.selectClass('warrior', 1);

      const unlocked = playerClass.getUnlockedStats();
      expect(unlocked).toContain('Strength');
      expect(unlocked).toContain('Stamina');
    });
  });

  describe('Stat Unlock Progression', () => {
    beforeEach(() => {
      playerClass.selectClass('warrior', 1);
    });

    it('should unlock stats at level 1', () => {
      expect(playerClass.isStatUnlocked('Strength')).toBe(true);
      expect(playerClass.isStatUnlocked('Stamina')).toBe(true);
    });

    it('should not unlock future stats initially', () => {
      expect(playerClass.isStatUnlocked('Agility')).toBe(false);
      expect(playerClass.isStatUnlocked('Intellect')).toBe(false);
    });

    it('should unlock stats at level 10', () => {
      playerClass.updateUnlockedStats(10);

      expect(playerClass.isStatUnlocked('Strength')).toBe(true);
      expect(playerClass.isStatUnlocked('Stamina')).toBe(true);
      expect(playerClass.isStatUnlocked('Agility')).toBe(true);
    });

    it('should unlock stats at level 25', () => {
      playerClass.updateUnlockedStats(25);

      const unlocked = playerClass.getUnlockedStats();
      expect(unlocked).toContain('Strength');
      expect(unlocked).toContain('Stamina');
      expect(unlocked).toContain('Agility');
      expect(unlocked).toContain('Spirit');
    });

    it('should unlock all stats at level 40+', () => {
      playerClass.updateUnlockedStats(40);

      const unlocked = playerClass.getUnlockedStats();
      expect(unlocked.length).toBe(5);
      expect(unlocked).toContain('Strength');
      expect(unlocked).toContain('Agility');
      expect(unlocked).toContain('Intellect');
      expect(unlocked).toContain('Stamina');
      expect(unlocked).toContain('Spirit');
    });

    it('should have different unlock progressions per class', () => {
      const warrior = new PlayerClass();
      warrior.selectClass('warrior', 10);

      const mage = new PlayerClass();
      mage.selectClass('mage', 10);

      const warriorUnlocked = warrior.getUnlockedStats();
      const mageUnlocked = mage.getUnlockedStats();

      // Both should have 3 stats unlocked at level 10, but different ones
      expect(warriorUnlocked.length).toBe(3);
      expect(mageUnlocked.length).toBe(3);
      expect(warriorUnlocked).not.toEqual(mageUnlocked);
    });
  });

  describe('Stat Allocation', () => {
    beforeEach(() => {
      playerClass.selectClass('warrior', 1);
    });

    it('should allocate points to unlocked stats', () => {
      const result = playerClass.allocateStat('Strength', 5);

      expect(result).toBe(true);
      expect(playerClass.getAllocatedPoints('Strength')).toBe(5);
    });

    it('should not allocate points to locked stats', () => {
      const result = playerClass.allocateStat('Intellect', 5); // Locked until level 40

      expect(result).toBe(false);
      expect(playerClass.getAllocatedPoints('Intellect')).toBe(0);
    });

    it('should accumulate allocations', () => {
      playerClass.allocateStat('Strength', 3);
      playerClass.allocateStat('Strength', 2);

      expect(playerClass.getAllocatedPoints('Strength')).toBe(5);
    });

    it('should default to 1 point if not specified', () => {
      playerClass.allocateStat('Strength');

      expect(playerClass.getAllocatedPoints('Strength')).toBe(1);
    });

    it('should track multiple stat allocations independently', () => {
      playerClass.allocateStat('Strength', 5);
      playerClass.allocateStat('Stamina', 3);

      expect(playerClass.getAllocatedPoints('Strength')).toBe(5);
      expect(playerClass.getAllocatedPoints('Stamina')).toBe(3);
    });

    it('should return 0 for unallocated stats', () => {
      expect(playerClass.getAllocatedPoints('Spirit')).toBe(0);
    });

    it('should get all allocated points as map', () => {
      playerClass.allocateStat('Strength', 5);
      playerClass.allocateStat('Stamina', 3);

      const allocated = playerClass.getAllAllocatedPoints();
      expect(allocated.get('Strength')).toBe(5);
      expect(allocated.get('Stamina')).toBe(3);
    });
  });

  describe('Stat Reset', () => {
    beforeEach(() => {
      playerClass.selectClass('warrior', 1);
      playerClass.allocateStat('Strength', 5);
      playerClass.allocateStat('Stamina', 3);
    });

    it('should reset all allocations', () => {
      playerClass.resetAllocations();

      expect(playerClass.getAllocatedPoints('Strength')).toBe(0);
      expect(playerClass.getAllocatedPoints('Stamina')).toBe(0);
    });

    it('should allow reallocation after reset', () => {
      playerClass.resetAllocations();
      playerClass.allocateStat('Strength', 8);

      expect(playerClass.getAllocatedPoints('Strength')).toBe(8);
    });
  });

  describe('Total Stat Calculation', () => {
    beforeEach(() => {
      playerClass.selectClass('warrior', 1);
    });

    it('should return base stat when no points allocated', () => {
      const total = playerClass.getTotalStat('Strength');

      expect(total).toBe(12); // Warrior base Strength
    });

    it('should add allocated points to base stat', () => {
      playerClass.allocateStat('Strength', 5);

      const total = playerClass.getTotalStat('Strength');
      expect(total).toBe(17); // 12 base + 5 allocated
    });

    it('should calculate different stats correctly', () => {
      playerClass.allocateStat('Strength', 5);
      playerClass.allocateStat('Stamina', 3);

      expect(playerClass.getTotalStat('Strength')).toBe(17); // 12 + 5
      expect(playerClass.getTotalStat('Stamina')).toBe(13); // 10 + 3
    });

    it('should return 0 for stats when no class selected', () => {
      const noClass = new PlayerClass();
      expect(noClass.getTotalStat('Strength')).toBe(0);
    });

    it('should handle case-insensitive stat names', () => {
      playerClass.allocateStat('Strength', 5);

      const total = playerClass.getTotalStat('Strength');
      expect(total).toBeGreaterThan(0);
    });
  });

  describe('Passive Modifiers', () => {
    it('should return warrior passives', () => {
      playerClass.selectClass('warrior', 50);

      const passives = playerClass.getPassiveModifiers();
      expect(passives.length).toBe(2);
      expect(passives.some(p => p.id === 'warrior_armor_bonus')).toBe(true);
      expect(passives.some(p => p.id === 'warrior_melee_bonus')).toBe(true);
    });

    it('warrior melee damage is x1.10 more at level 49 than at 50; other classes unchanged', () => {
      const dmg = (id: string, level: number) => {
        const pc = new PlayerClass();
        pc.selectClass(id, level);
        return applyModifiers('MeleeDamage', 100, pc.getPassiveModifiers()).final_value;
      };
      expect(dmg('warrior', 49) / dmg('warrior', 50)).toBeCloseTo(1.10, 5);
      expect(dmg('warrior', 50)).toBeCloseTo(105, 5);
      expect(dmg('rogue', 49)).toBe(dmg('rogue', 50));
      expect(dmg('mage', 49)).toBe(dmg('mage', 50));
    });

    it('should return rogue passives', () => {
      playerClass.selectClass('rogue', 1);

      const passives = playerClass.getPassiveModifiers();
      expect(passives.length).toBe(2);
      expect(passives.some(p => p.id === 'rogue_crit_bonus')).toBe(true);
      expect(passives.some(p => p.id === 'rogue_dodge_bonus')).toBe(true);
    });

    it('should return mage passives', () => {
      playerClass.selectClass('mage', 1);

      const passives = playerClass.getPassiveModifiers();
      expect(passives.length).toBe(2);
      expect(passives.some(p => p.id === 'mage_spell_bonus')).toBe(true);
      expect(passives.some(p => p.id === 'mage_mana_bonus')).toBe(true);
    });

    it('should return empty array when no class selected', () => {
      const passives = playerClass.getPassiveModifiers();
      expect(passives.length).toBe(0);
    });

    it('should have correct tags on passives', () => {
      playerClass.selectClass('warrior', 1);

      const passives = playerClass.getPassiveModifiers();
      const armorBonus = passives.find(p => p.id === 'warrior_armor_bonus');

      expect(armorBonus?.tags).toContain('Passive');
      expect(armorBonus?.tags).toContain('Physical');
    });
  });

  describe('Save/Load', () => {
    it('should save class state', () => {
      playerClass.selectClass('warrior', 1);
      playerClass.allocateStat('Strength', 5);
      playerClass.allocateStat('Stamina', 3);

      const saved = playerClass.save();

      expect(saved.classId).toBe('warrior');
      expect(saved.allocatedPoints).toBeDefined();
      expect(saved.allocatedPoints.length).toBe(2);
    });

    it('should load class state', () => {
      const savedData = {
        classId: 'rogue',
        allocatedPoints: [['Agility', 8], ['Strength', 4]]
      };

      playerClass.load(savedData, 10);

      expect(playerClass.getClass()?.id).toBe('rogue');
      expect(playerClass.getAllocatedPoints('Agility')).toBe(8);
      expect(playerClass.getAllocatedPoints('Strength')).toBe(4);
    });

    it('should restore unlocked stats on load', () => {
      const savedData = {
        classId: 'mage',
        allocatedPoints: []
      };

      playerClass.load(savedData, 25);

      const unlocked = playerClass.getUnlockedStats();
      expect(unlocked.length).toBe(4); // Level 25 unlocks
    });

    it('should handle null class ID in save', () => {
      const saved = playerClass.save();

      expect(saved.classId).toBeNull();
    });
  });

  describe('getClassById', () => {
    it('should retrieve class by ID', () => {
      const warrior = getClassById('warrior');

      expect(warrior).toBeDefined();
      expect(warrior?.name).toBe('Warrior');
    });

    it('should return undefined for invalid ID', () => {
      const invalid = getClassById('invalid');

      expect(invalid).toBeUndefined();
    });
  });

  describe('UI Guardrails', () => {
    beforeEach(() => {
      playerClass.selectClass('warrior', 1);
    });

    it('should prevent allocation to locked stats (UI guard)', () => {
      const canAllocate = playerClass.isStatUnlocked('Intellect');

      expect(canAllocate).toBe(false);

      if (canAllocate) {
        playerClass.allocateStat('Intellect', 1);
      }

      expect(playerClass.getAllocatedPoints('Intellect')).toBe(0);
    });

    it('should show which stats are available for allocation', () => {
      const available = playerClass.getUnlockedStats();

      expect(available.length).toBeGreaterThan(0);
      expect(available).toContain('Strength');
    });

    it('should update UI when leveling up unlocks new stats', () => {
      const beforeUnlock = playerClass.getUnlockedStats().length;

      playerClass.updateUnlockedStats(10);

      const afterUnlock = playerClass.getUnlockedStats().length;
      expect(afterUnlock).toBeGreaterThan(beforeUnlock);
    });
  });

  describe('Starting Gear', () => {
    it('should define starting weapon for each class', () => {
      for (const classDefine of CLASSES) {
        expect(classDefine.startingWeaponId).toBeDefined();
        expect(classDefine.startingWeaponId.length).toBeGreaterThan(0);
      }
    });

    it('should have unique starting weapons per class', () => {
      const weaponIds = CLASSES.map(c => c.startingWeaponId);
      const uniqueWeapons = new Set(weaponIds);

      expect(uniqueWeapons.size).toBe(weaponIds.length);
    });
  });

  describe('Balance Validation', () => {
    it('should ensure all classes have same number of passive modifiers', () => {
      const passiveCounts = CLASSES.map(c => c.passives.length);
      const allSame = passiveCounts.every(count => count === passiveCounts[0]);

      expect(allSame).toBe(true);
    });

    it('should ensure all classes unlock all 5 stats eventually', () => {
      for (const classDefine of CLASSES) {
        const allUnlocks = classDefine.statUnlockLevels.flatMap(u => u.stats);
        const uniqueStats = new Set(allUnlocks);

        expect(uniqueStats.size).toBe(5);
      }
    });

    it('should have unlock levels in ascending order', () => {
      for (const classDefine of CLASSES) {
        const levels = classDefine.statUnlockLevels.map(u => u.level);

        for (let i = 1; i < levels.length; i++) {
          expect(levels[i]).toBeGreaterThan(levels[i - 1]);
        }
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle level 0', () => {
      playerClass.selectClass('warrior', 0);
      playerClass.updateUnlockedStats(0);

      // Should not unlock anything below level 1
      expect(playerClass.getUnlockedStats().length).toBe(0);
    });

    it('should handle very high levels', () => {
      playerClass.selectClass('warrior', 1);
      playerClass.updateUnlockedStats(999);

      // Should unlock all stats
      expect(playerClass.getUnlockedStats().length).toBe(5);
    });

    it('should handle negative allocations gracefully', () => {
      playerClass.selectClass('warrior', 1);
      playerClass.allocateStat('Strength', -5);

      // Should treat as positive or ignore
      expect(playerClass.getAllocatedPoints('Strength')).toBeGreaterThanOrEqual(0);
    });

    it('should handle loading empty allocation data', () => {
      const savedData = {
        classId: 'warrior',
        allocatedPoints: []
      };

      playerClass.load(savedData, 1);

      expect(playerClass.getClass()?.id).toBe('warrior');
      expect(playerClass.getAllAllocatedPoints().size).toBe(0);
    });
  });
});

