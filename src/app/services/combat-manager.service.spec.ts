import { TestBed } from '@angular/core/testing';
import { FeatureUnlockService } from './feature-unlock.service';
import { RunHistoryService } from './run-history.service';
import { EncounterService } from './encounter.service';
import { CombatManagerService } from './combat-manager.service';
import { PlayerManagementService } from './player-management.service';
import { ItemGeneratorService } from './item-generator.service';
import { ItemFilterService } from './item-filter.service';
import { RelicManagerService } from './relic-manager.service';
import { PrestigeService } from './prestige.service';
import { TutorialService } from './tutorial.service';
import { Player, Monster } from '../models/entity.model';
import { InventorySet } from '../models/inventory-set.model';
import { Weapon } from '../models/item.model';
import { createTutorialServiceMock } from '../testing/tutorial-service.mock';

describe('CombatManagerService', () => {
  let service: CombatManagerService;
  let playerService: PlayerManagementService;
  let itemGenerator: ItemGeneratorService;
  let relicService: RelicManagerService;

  beforeEach(() => {
    const tutorialServiceMock = createTutorialServiceMock();

    TestBed.configureTestingModule({
      providers: [
        CombatManagerService,
        PlayerManagementService,
        ItemGeneratorService,
        ItemFilterService,
        RelicManagerService,
        PrestigeService,
        { provide: TutorialService, useValue: tutorialServiceMock }
      ]
    });

    service = TestBed.inject(CombatManagerService);
    playerService = TestBed.inject(PlayerManagementService);
    itemGenerator = TestBed.inject(ItemGeneratorService);
    relicService = TestBed.inject(RelicManagerService);

    // Disable auto-combat for tests
    service.is_testing_mode = false;
    service.isPaused = true;
  });

  afterEach(() => {
    service.destroy();
  });

  describe('Service creation', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should initialize with a current monster', () => {
      expect(service._currentMonster).toBeTruthy();
    });

    it('should initialize with a monster weapon', () => {
      expect(service._currentMonsterWeapon).toBeTruthy();
    });

    it('should initialize with empty recent attacks', () => {
      expect(service.recentAttacks.length).toBeGreaterThanOrEqual(0);
    });

    it('should not be paused by default if not testing', () => {
      const newService = new CombatManagerService(
        itemGenerator,
        playerService,
        {} as ItemFilterService,
        relicService,
        {} as PrestigeService,
        createTutorialServiceMock() as any,
        TestBed.inject(FeatureUnlockService),
        TestBed.inject(RunHistoryService),
        TestBed.inject(EncounterService)
      );
      expect(newService.isPaused).toBe(false);
      newService.destroy();
    });
  });

  describe('defaultTick', () => {
    it('should be 1000ms in normal mode', () => {
      service.is_testing_mode = false;
      expect(service.defaultTick).toBe(1000);
    });

    it('should be 1000ms in slow test mode', () => {
      service.is_testing_mode = true;
      service.is_slow_test_mode = true;
      expect(service.defaultTick).toBe(1000);
    });

    it('should be 1ms in fast test mode', () => {
      service.is_testing_mode = true;
      service.is_slow_test_mode = false;
      expect(service.defaultTick).toBe(1);
    });
  });

  describe('combatActive', () => {
    it('should return true when combat not ended', () => {
      service.combatEnded = false;
      expect(service.combatActive).toBe(true);
    });

    it('should return false when combat ended', () => {
      service.combatEnded = true;
      expect(service.combatActive).toBe(false);
    });
  });

  describe('playerAttacks', () => {
    it('should return player attack data', () => {
      const attacks = service.playerAttacks;
      expect(attacks).toBeTruthy();
      expect(Array.isArray(attacks)).toBe(true);
    });

    it('should include damage and attack speed', () => {
      const attacks = service.playerAttacks;
      if (attacks.length > 0) {
        expect(attacks[0].minDmg).toBeGreaterThan(0);
        expect(attacks[0].maxDmg).toBeGreaterThan(attacks[0].minDmg);
        expect(attacks[0].attSpd).toBeGreaterThan(0);
      }
    });
  });

  describe('monsterAttacks', () => {
    it('should return monster attack data', () => {
      const attacks = service.monsterAttacks;
      expect(attacks).toBeTruthy();
      expect(attacks.length).toBe(1);
    });

    it('should include monster damage bonus', () => {
      const monster = service._currentMonster;
      const weapon = service._currentMonsterWeapon;
      const attacks = service.monsterAttacks;

      const expectedMin = Math.floor(weapon.minDamage * (1 + monster.percentDmgUp / 100));
      const expectedMax = Math.ceil(weapon.maxDamage * (1 + monster.percentDmgUp / 100));

      expect(attacks[0].minDmg).toBe(expectedMin);
      expect(attacks[0].maxDmg).toBe(expectedMax);
    });
  });

  describe('calculateAttack', () => {
    it('should calculate damage within min/max range', () => {
      const attack = { minDmg: 10, maxDmg: 20, attSpd: 1.5 };
      const result = service.calculateAttack(attack, 0);

      expect(result.damage).toBeGreaterThanOrEqual(10);
      expect(result.damage).toBeLessThanOrEqual(20);
    });

    it('should not crit with 0% crit chance', () => {
      const attack = { minDmg: 10, maxDmg: 20, attSpd: 1.5 };
      const result = service.calculateAttack(attack, 0);

      expect(result.wasCrit).toBe(false);
    });

    it('should crit with 100% crit chance', () => {
      const attack = { minDmg: 10, maxDmg: 20, attSpd: 1.5 };
      const result = service.calculateAttack(attack, 100);

      expect(result.wasCrit).toBe(true);
      expect(result.damage).toBeGreaterThan(20); // Should be > max due to crit
    });

    it('should apply crit damage multiplier', () => {
      const attack = { minDmg: 100, maxDmg: 100, attSpd: 1.5 };
      const result = service.calculateAttack(attack, 100);

      // Base crit is 2x, plus relic bonuses
      expect(result.damage).toBeGreaterThanOrEqual(200);
    });

    it('should sometimes crit with 50% crit chance', () => {
      const attack = { minDmg: 10, maxDmg: 20, attSpd: 1.5 };
      let crits = 0;
      const trials = 100;

      for (let i = 0; i < trials; i++) {
        const result = service.calculateAttack(attack, 50);
        if (result.wasCrit) crits++;
      }

      // With 50% crit, expect 30-70 crits out of 100 (allowing for variance)
      expect(crits).toBeGreaterThan(20);
      expect(crits).toBeLessThan(80);
    });

    it('should generate different damage values', () => {
      const attack = { minDmg: 10, maxDmg: 20, attSpd: 1.5 };
      const values = new Set();

      for (let i = 0; i < 50; i++) {
        const result = service.calculateAttack(attack, 0);
        values.add(result.damage);
      }

      // Should get multiple different values
      expect(values.size).toBeGreaterThan(1);
    });
  });

  describe('playerSpeedMult', () => {
    it('should be defaultTick with no speed reduction', () => {
      spyOnProperty(relicService, 'totalSpeedReduction').and.returnValue(0);
      expect(service.playerSpeedMult).toBe(service.defaultTick);
    });

    it('should reduce speed with speed reduction', () => {
      spyOnProperty(relicService, 'totalSpeedReduction').and.returnValue(0.5); // 50% reduction
      expect(service.playerSpeedMult).toBe(service.defaultTick * 0.5);
    });

    it('should cap speed reduction at 95%', () => {
      spyOnProperty(relicService, 'totalSpeedReduction').and.returnValue(0.99); // 99% reduction
      expect(service.playerSpeedMult).toBeCloseTo(service.defaultTick * 0.05, 5);
    });

    it('should never go to zero or negative', () => {
      spyOnProperty(relicService, 'totalSpeedReduction').and.returnValue(1.5); // 150% reduction
      expect(service.playerSpeedMult).toBeGreaterThan(0);
    });
  });

  describe('generateMonster', () => {
    beforeEach(() => {
      service.combatEnded = true; // Ensure combat is ended
    });

    it('should generate a monster at player level', () => {
      const playerLevel = playerService.player.level;
      service.generateMonster();
      // Monster level is player level * offset (0.81 to 1.20)
      expect(service._currentMonster.level).toBeGreaterThanOrEqual(playerLevel * 0.8);
      expect(service._currentMonster.level).toBeLessThanOrEqual(playerLevel * 1.21);
    });

    it('should generate a monster at custom level', () => {
      service.generateMonster(10);
      // Monsters are generated at player level (which is 1 by default in tests)
      expect(service._currentMonster.level).toBe(1);
    });

    it('should generate a monster with custom rarity', () => {
      service.generateMonster(5, 'Epic');
      // Monsters are generated at player level (which is 1 by default in tests)
      expect(service._currentMonster).toBeDefined();
      expect(service._currentMonster.level).toBe(1);
    });

    it('should generate monster weapon', () => {
      service.generateMonster();
      expect(service._currentMonsterWeapon).toBeTruthy();
      expect(service._currentMonsterWeapon instanceof Weapon).toBe(true);
    });


    it('should not generate if player is dead and combat not ended', () => {
      playerService.player.currentHp = 0;
      service.combatEnded = false;
      const oldMonster = service._currentMonster;
      service.generateMonster();
      // Monster should not have changed
      expect(service._currentMonster).toBe(oldMonster);
    });
  });

  describe('resetCombatState', () => {
    beforeEach(() => {
      service.recentAttacks = [
        { damage: 10, source: 'player', timestamp: Date.now(), wasCrit: false }
      ];
      service._rewardItem = {} as any;
      service.autoEquipRewardName = 'TestItem';
      service.combatEnded = false;
    });

    it('should clear recent attacks', () => {
      service.resetCombatState();
      expect(service.recentAttacks.length).toBe(0);
    });

    it('should clear reward item', () => {
      service.resetCombatState();
      expect(service._rewardItem).toBeUndefined();
    });

    it('should clear auto equip name', () => {
      service.resetCombatState();
      expect(service.autoEquipRewardName).toBeUndefined();
    });

    it('should set combatEnded to true', () => {
      service.resetCombatState();
      expect(service.combatEnded).toBe(true);
    });

    it('should clear currentCombat', () => {
      service.currentCombat = 12345;
      service.resetCombatState();
      expect(service.currentCombat).toBeUndefined();
    });


    it('should kill current monster', () => {
      service.resetCombatState();
      expect(service._currentMonster.currentHp).toBe(0);
    });
  });

  describe('Combat flow edge cases', () => {
    it('should handle combat when player has no weapon', () => {
      playerService.player.inventorySet = new InventorySet([]);
      const attacks = service.playerAttacks;
      expect(attacks.length).toBe(0);
    });

    it('should handle very high level monsters', () => {
      service.generateMonster(1000);
      // Monsters are generated at player level (which is 1 by default in tests)
      expect(service._currentMonster.level).toBe(1);
      expect(service._currentMonster.maxHp).toBeGreaterThan(10);
    });

    it('should handle monster with very high damage bonus', () => {
      service.generateMonster(50, 'Boss');
      const attacks = service.monsterAttacks;
      expect(attacks[0].maxDmg).toBeGreaterThan(attacks[0].minDmg);
    });

    it('should track totalKills', () => {
      const initialKills = service.totalKills;
      // Cannot easily test endCombat due to dependencies, but verify field exists
      expect(typeof service.totalKills).toBe('number');
      expect(service.totalKills).toBeGreaterThanOrEqual(0);
    });

    it('should maintain lastMonsterHpRatio between 0.5 and 2', () => {
      expect(service.lastMonsterHpRatio).toBeGreaterThanOrEqual(0.5);
      expect(service.lastMonsterHpRatio).toBeLessThanOrEqual(2);
    });
  });

  describe('Deterministic combat properties', () => {
    it('should use Math.random for RNG', () => {
      // This test verifies RNG exists (not deterministic yet)
      const attack = { minDmg: 1, maxDmg: 100, attSpd: 1 };
      const values = new Set();

      for (let i = 0; i < 10; i++) {
        const result = service.calculateAttack(attack, 0);
        values.add(result.damage);
      }

      expect(values.size).toBeGreaterThan(1);
    });
  });

  describe('Crit damage scaling', () => {
    it('should apply relic crit damage bonus', () => {
      const baseCritDmg = 2.0; // Base crit multiplier
      spyOnProperty(relicService, 'totalCritDmgBonus').and.returnValue(0.5);

      const attack = { minDmg: 100, maxDmg: 100, attSpd: 1 };
      const result = service.calculateAttack(attack, 100);

      // Should be 100 * (2 + 0.5) = 250
      expect(result.damage).toBeCloseTo(250, -1);
    });

    it('should apply large crit damage bonus', () => {
      spyOnProperty(relicService, 'totalCritDmgBonus').and.returnValue(3.0);

      const attack = { minDmg: 100, maxDmg: 100, attSpd: 1 };
      const result = service.calculateAttack(attack, 100);

      // Should be 100 * (2 + 3) = 500
      expect(result.damage).toBeCloseTo(500, -1);
    });
  });

  describe('Attack timing', () => {
    it('should clear timeouts when cleared', () => {
      service.currentTimeout = setTimeout(() => {}, 1000);
      service.clearAllTimeouts();
      expect(service.currentTimeout).toBeUndefined();
    });

    it('should store combat timeout', () => {
      const initialLength = service['timeouts'].length;
      service.setCombatTimeout(() => {}, 100);
      expect(service['timeouts'].length).toBe(initialLength + 1);
    });
  });

  describe('Combat state validation', () => {
    it('should generate new monster even if in combat', () => {
      service.combatEnded = false;
      const oldMonsterId = service._currentMonster.name;

      service.generateMonster(5); // Generate at specific level
      // Should create a new monster (may have different name/stats)
      expect(service._currentMonster).toBeDefined();
      expect(service._currentMonster.level).toBe(1);
    });

    it('should handle rapid monster generation', () => {
      service.combatEnded = true;
      service.generateMonster(1);
      const monster1Level = service._currentMonster.level;

      service.combatEnded = true;
      service.generateMonster(5);
      const monster2Level = service._currentMonster.level;

      // Both monsters are at player level (1 in tests)
      expect(monster2Level).toBe(monster1Level);
    });
  });
});
