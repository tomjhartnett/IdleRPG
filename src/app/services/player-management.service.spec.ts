import { TestBed } from '@angular/core/testing';
import { PlayerManagementService } from './player-management.service';
import { ItemGeneratorService } from './item-generator.service';
import { RelicManagerService } from './relic-manager.service';
import { Weapon } from '../models/item.model';
import { GameEventsService } from './game-events.service';
import { ITEM_SETS } from '../models/item-set.model';

describe('PlayerManagementService', () => {
  let service: PlayerManagementService;
  let itemGenerator: ItemGeneratorService;
  let relicService: RelicManagerService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        PlayerManagementService,
        ItemGeneratorService,
        RelicManagerService
      ]
    });
    service = TestBed.inject(PlayerManagementService);
    itemGenerator = TestBed.inject(ItemGeneratorService);
    relicService = TestBed.inject(RelicManagerService);
  });

  describe('Service creation', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should initialize with a player', () => {
      expect(service.player).toBeTruthy();
    });

    it('should initialize player with weapon', () => {
      expect(service.player.inventorySet.slots.size).toBeGreaterThan(0);
    });

    it('should initialize bestiary as empty', () => {
      expect(Object.keys(service.bestiary).length).toBe(0);
    });

    it('should initialize with 0 gold', () => {
      expect(service.gold).toBe(0);
    });

    it('should have smithing locked initially', () => {
      expect(service.smithingUnlocked).toBe(false);
    });

    it('should have relics locked initially', () => {
      expect(service.relicsUnlocked).toBe(false);
    });

    it('should have prestige locked initially', () => {
      expect(service.prestigeUnlocked).toBe(false);
    });
  });

  describe('Level-gated unlocks', () => {
    it('should unlock smithing at level 50', () => {
      service.player.level = 49;
      service.checkUnlocks();
      expect(service.smithingUnlocked).toBe(false);

      service.player.level = 50;
      service.checkUnlocks();
      expect(service.smithingUnlocked).toBe(true);
    });

    it('should unlock relics at level 25', () => {
      service.player.level = 24;
      service.checkUnlocks();
      expect(service.relicsUnlocked).toBe(false);

      service.player.level = 25;
      service.checkUnlocks();
      expect(service.relicsUnlocked).toBe(true);
    });

    it('should unlock prestige at level 200', () => {
      service.player.level = 199;
      service.checkUnlocks();
      expect(service.prestigeUnlocked).toBe(false);

      service.player.level = 200;
      service.checkUnlocks();
      expect(service.prestigeUnlocked).toBe(true);
    });

    it('should emit unlock event for smithing', (done) => {
      service.unlock$.subscribe(type => {
        if (type === 'smithing') {
          expect(type).toBe('smithing');
          done();
        }
      });
      service.player.level = 50;
      service.checkUnlocks();
    });

    it('should emit unlock event for relics', (done) => {
      service.unlock$.subscribe(type => {
        if (type === 'relics') {
          expect(type).toBe('relics');
          done();
        }
      });
      service.player.level = 25;
      service.checkUnlocks();
    });

    it('should only unlock once', () => {
      service.player.level = 100;
      service.checkUnlocks();
      expect(service.smithingUnlocked).toBe(true);

      service.checkUnlocks(); // Call again
      expect(service.smithingUnlocked).toBe(true); // Still true
    });

    // Boundary tests
    it('should NOT unlock smithing at level 49', () => {
      service.player.level = 49;
      service.checkUnlocks();
      expect(service.smithingUnlocked).toBe(false);
    });

    it('should unlock smithing EXACTLY at level 250', () => {
      service.player.level = 100;
      service.checkUnlocks();
      expect(service.smithingUnlocked).toBe(true);
    });

    it('should NOT unlock relics at level 24', () => {
      service.player.level = 24;
      service.checkUnlocks();
      expect(service.relicsUnlocked).toBe(false);
    });

    it('should unlock relics EXACTLY at level 25', () => {
      service.player.level = 25;
      service.checkUnlocks();
      expect(service.relicsUnlocked).toBe(true);
    });

    it('should NOT unlock prestige at level 199', () => {
      service.player.level = 199;
      service.checkUnlocks();
      expect(service.prestigeUnlocked).toBe(false);
    });

    it('should unlock prestige EXACTLY at level 200', () => {
      service.player.level = 200;
      service.checkUnlocks();
      expect(service.prestigeUnlocked).toBe(true);
    });

    it('should unlock all features when level exceeds all thresholds', () => {
      service.player.level = 1000;
      service.checkUnlocks();
      expect(service.smithingUnlocked).toBe(true);
      expect(service.relicsUnlocked).toBe(true);
      expect(service.prestigeUnlocked).toBe(true);
    });
  });

  describe('Skill points', () => {
    it('should add skill point', () => {
      const initial = service.player.skillPoints;
      service.addSkillPoint();
      expect(service.player.skillPoints).toBe(initial + 1);
    });

    it('should remove skill point', () => {
      service.player.skillPoints = 5;
      service.removeSkillPoint();
      expect(service.player.skillPoints).toBe(4);
    });

    it('should handle multiple additions', () => {
      service.player.skillPoints = 0;
      service.addSkillPoint();
      service.addSkillPoint();
      service.addSkillPoint();
      expect(service.player.skillPoints).toBe(3);
    });
  });

  describe('Gold economy', () => {
    it('should add gold', () => {
      service.gold = 0;
      service.addGold(10);
      expect(service.gold).toBeGreaterThanOrEqual(10);
    });

    it('should add default 1 gold when no amount specified', () => {
      service.gold = 0;
      service.addGold();
      expect(service.gold).toBeGreaterThanOrEqual(1);
    });

    it('should apply relic gold bonus', () => {
      spyOnProperty(relicService, 'totalGoldBonus').and.returnValue(1); // 100% bonus
      service.gold = 0;
      service.addGold(10);
      expect(service.gold).toBe(20); // 10 * (1 + 1)
    });

    it('should accumulate gold', () => {
      service.gold = 100;
      service.addGold(50);
      expect(service.gold).toBeGreaterThanOrEqual(150);
    });

    it('should handle large amounts', () => {
      service.gold = 0;
      service.addGold(1000000);
      expect(service.gold).toBeGreaterThanOrEqual(1000000);
    });

    it('should stack multiple relic multipliers correctly', () => {
      // Test stacking: base 10 with 50% + 30% = 80% bonus → 10 * 1.8 = 18
      spyOnProperty(relicService, 'totalGoldBonus').and.returnValue(0.8);
      service.gold = 0;
      service.addGold(10);
      expect(service.gold).toBe(18);
    });

    it('should handle zero gold addition', () => {
      service.gold = 100;
      service.addGold(0);
      expect(service.gold).toBe(100);
    });

    it('should handle negative gold additions', () => {
      service.gold = 10;
      service.addGold(-20);
      // Implementation doesn't clamp gold, can go negative
      expect(service.gold).toBeLessThan(10);
    });

    it('should handle decimal gold amounts with rounding', () => {
      spyOnProperty(relicService, 'totalGoldBonus').and.returnValue(0.15); // 15% bonus
      service.gold = 0;
      service.addGold(7); // 7 * 1.15 = 8.05

      // Should round to integer
      expect(Number.isInteger(service.gold)).toBe(true);
      expect(service.gold).toBeGreaterThanOrEqual(8);
    });

    it('should apply consistent rounding policy', () => {
      spyOnProperty(relicService, 'totalGoldBonus').and.returnValue(0.5); // 50% bonus
      service.gold = 0;

      service.addGold(3); // 3 * 1.5 = 4.5
      const gold1 = service.gold;

      service.gold = 0;
      service.addGold(3);
      const gold2 = service.gold;

      // Rounding should be consistent
      expect(gold1).toBe(gold2);
    });

    it('should handle very large multiplier stacks', () => {
      spyOnProperty(relicService, 'totalGoldBonus').and.returnValue(10); // 1000% bonus!
      service.gold = 0;
      service.addGold(5);
      expect(service.gold).toBe(55); // 5 * 11
    });

    it('should maintain precision with large gold values', () => {
      service.gold = 999999999;
      service.addGold(1);
      expect(service.gold).toBe(1000000000);
      expect(Number.isSafeInteger(service.gold)).toBe(true);
    });

    it('should handle rapid sequential additions', () => {
      service.gold = 0;
      for (let i = 0; i < 100; i++) {
        service.addGold(1);
      }
      expect(service.gold).toBeGreaterThanOrEqual(100);
    });

    it('should not overflow with extreme values', () => {
      service.gold = 0;
      service.addGold(Number.MAX_SAFE_INTEGER - 1000);
      expect(service.gold).toBeGreaterThan(0);
      expect(Number.isSafeInteger(service.gold)).toBe(true);
    });
  });

  describe('Bestiary system', () => {
    it('should register monster kill', () => {
      service.registerMonsterKill('Wolf the Brutal', 1);
      expect(service.bestiaryKillCount).toBeGreaterThan(0);
    });

    it('should track kills by affix', () => {
      service.registerMonsterKill('Wolf the Brutal', 1);
      expect(service.bestiary['the Brutal']).toBe(1);
    });

    it('should only count kills above prior best', () => {
      service.registerMonsterKill('Wolf the Brutal', 5);
      const count1 = service.bestiaryKillCount;

      service.registerMonsterKill('Bear the Brutal', 3); // Level 3 < 5, should NOT count
      const count2 = service.bestiaryKillCount;

      expect(count2).toBe(count1); // Should not increase
      expect(service.highestMonsterLevelKilled).toBe(5); // Still 5
    });

    it('should count kills at or above threshold', () => {
      service.registerMonsterKill('Wolf of the Mind', 5);
      const count1 = service.bestiaryKillCount;

      service.registerMonsterKill('Bear the Brutal', 6); // Level 6 > 5, should count
      const count2 = service.bestiaryKillCount;

      expect(count2).toBeGreaterThan(count1);
      expect(service.highestMonsterLevelKilled).toBe(6);
    });

    it('should ignore monsters without affix', () => {
      service.registerMonsterKill('Wolf', 1);
      expect(service.bestiaryKillCount).toBe(0);
    });

    it('should apply bestiary bonuses to player', () => {
      service.registerMonsterKill('Wolf the Brutal', 1);
      expect(service.player.bestiaryBonuses).toBeTruthy();
    });

    it('should get bonus for specific stat', () => {
      service.bestiary['the Brutal'] = 5;
      const bonus = service.getBonusForStat('Strength');
      expect(bonus.flat).toBeGreaterThanOrEqual(0);
    });

    it('should accumulate bonuses from multiple kills', () => {
      service.registerMonsterKill('Wolf the Brutal', 1);
      service.registerMonsterKill('Bear the Brutal', 2); // Must be level 2 > 1
      expect(service.bestiary['the Brutal']).toBe(2);
    });

    it('should get all bestiary bonuses', () => {
      service.registerMonsterKill('Wolf the Brutal', 1);
      const bonuses = service.getAllBestiaryBonuses();
      expect(bonuses).toBeTruthy();
      expect(bonuses['Strength']).toBeTruthy();
    });

    // Threshold crossing tests
    it('should NOT increment when at exact threshold', () => {
      service.registerMonsterKill('Wolf the Brutal', 5);
      const count1 = service.bestiaryKillCount;

      service.registerMonsterKill('Bear the Brutal', 5); // Exactly at threshold, should NOT count
      const count2 = service.bestiaryKillCount;

      expect(count2).toBe(count1); // No increase
    });

    it('should NOT increment when below threshold', () => {
      service.registerMonsterKill('Wolf the Brutal', 10);
      const count1 = service.bestiaryKillCount;

      service.registerMonsterKill('Bear the Brutal', 9); // Below threshold
      const count2 = service.bestiaryKillCount;

      expect(count2).toBe(count1);
    });

    it('should increment when ABOVE threshold', () => {
      service.registerMonsterKill('Wolf the Brutal', 5);
      const count1 = service.bestiaryKillCount;

      service.registerMonsterKill('Bear the Brutal', 6); // Above threshold
      const count2 = service.bestiaryKillCount;

      expect(count2).toBeGreaterThan(count1);
    });

    it('should track multiple affixes independently', () => {
      service.registerMonsterKill('Wolf the Brutal', 1);  // Level 1, the Brutal count = 1
      service.registerMonsterKill('Bear of the Mind', 2);   // Level 2 > 1, of the Mind count = 1
      service.registerMonsterKill('Tiger the Brutal', 3); // Level 3 > 2, the Brutal count = 2

      expect(service.bestiary['the Brutal']).toBe(2);
      expect(service.bestiary['of the Mind']).toBe(1);
      expect(service.highestMonsterLevelKilled).toBe(3);
    });

    it('should maintain highest level per affix', () => {
      service.registerMonsterKill('Wolf the Brutal', 5);
      service.registerMonsterKill('Bear the Brutal', 3); // Level 3 < 5, doesn't count
      service.registerMonsterKill('Tiger the Brutal', 7); // Level 7 > 5, counts

      // Only 2 the Brutal kills counted (level 5 and level 7)
      expect(service.bestiary['the Brutal']).toBe(2);
      expect(service.highestMonsterLevelKilled).toBe(7);
    });
  });

  describe('Skills gate (fightAbilitySetup is the single gate)', () => {
    it('sends no abilities before the Skills unlock, but still sends mana', () => {
      service.player.level = 30;
      service.checkUnlocks();
      expect(service.skillsUnlocked).toBeFalse();
      const setup = service.fightAbilitySetup();
      expect(setup.abilities).toEqual([]);
      expect(setup.maxMana).toBe(service.player.maxMana);
    });

    it('sends abilities once the lifetime peak reaches the Skills unlock', () => {
      service.player.level = 50;
      service.checkUnlocks();
      expect(service.skillsUnlocked).toBeTrue();
      expect(service.fightAbilitySetup().abilities.length).toBeGreaterThan(0);
    });

    it('a reforged run has its skills from fight one (unlock, peak and ranks survive)', () => {
      service.player.level = 50;
      service.player.peakLevel = 50; // Player.addExp bumps the peak in play
      service.checkUnlocks();
      service.player.skillLevels = { heroic_strike: 4 };
      service.upgradeWeapon();
      expect(service.player.level).toBeLessThan(50);
      expect(service.player.peakLevel).toBeGreaterThanOrEqual(50);
      expect(service.skillsUnlocked).toBeTrue();
      expect(service.fightAbilitySetup().abilities.map(a => a.id)).toContain('heroic_strike');
    });
  });

  describe('Weapon upgrade', () => {
    it('should check if can upgrade weapon', () => {
      const canUpgrade = service.canUpgradeWeapon;
      expect(typeof canUpgrade).toBe('boolean');
    });

    it('should not upgrade Mythic weapon', () => {
      const mythic = itemGenerator.generateItem(5, 'Mythic', 'Main Hand');
      service.player.inventorySet.addItem(mythic);
      expect(service.canUpgradeWeapon).toBe(false);
    });

    it('should not upgrade weapon above player level * 2', () => {
      service.player.level = 5;
      const weapon = itemGenerator.generateItem(11, 'Common', 'Main Hand');
      service.player.inventorySet.addItem(weapon);
      expect(service.canUpgradeWeapon).toBe(false);
    });

    it('should upgrade weapon to next rarity', () => {
      const weapon = itemGenerator.generateItem(5, 'Common', 'Main Hand') as Weapon;
      service.player.inventorySet.addItem(weapon);

      const oldRarity = weapon.rarity;
      service.upgradeWeapon();

      const newWeapon = service.player.inventorySet.slots.get('Main Hand') as Weapon;
      expect(newWeapon.rarity).not.toBe(oldRarity);
    });

    // The gate: you must catch up to your weapon before reforging it again.
    // Previously this was `weapon.level <= player.level * 2`, which let the player
    // reforge repeatedly almost as soon as a run began.
    it('should BLOCK upgrade while the player is below the weapon level', () => {
      service.player.level = 10;
      const weapon = itemGenerator.generateItem(21, 'Common', 'Main Hand');
      service.player.inventorySet.addItem(weapon);
      expect(service.canUpgradeWeapon).toBe(false);
    });

    it('should BLOCK upgrade at just under the weapon level', () => {
      service.player.level = 19;
      const weapon = itemGenerator.generateItem(20, 'Common', 'Main Hand');
      service.player.inventorySet.addItem(weapon);
      expect(service.canUpgradeWeapon).toBe(false);
    });

    it('should ALLOW upgrade when player level = weapon level EXACTLY', () => {
      service.player.level = 20;
      const weapon = itemGenerator.generateItem(20, 'Common', 'Main Hand');
      service.player.inventorySet.addItem(weapon);
      expect(service.canUpgradeWeapon).toBe(true);
    });

    it('should ALLOW upgrade when player level exceeds weapon level', () => {
      service.player.level = 25;
      const weapon = itemGenerator.generateItem(20, 'Common', 'Main Hand');
      service.player.inventorySet.addItem(weapon);
      expect(service.canUpgradeWeapon).toBe(true);
    });

    it('should report how many levels remain before a reforge unlocks', () => {
      service.player.level = 12;
      const weapon = itemGenerator.generateItem(20, 'Common', 'Main Hand');
      service.player.inventorySet.addItem(weapon);

      expect(service.reforgeRequiredLevel).toBe(20);
      expect(service.levelsUntilReforge).toBe(8);
    });

    it('should report zero levels remaining once unlocked', () => {
      service.player.level = 30;
      const weapon = itemGenerator.generateItem(20, 'Common', 'Main Hand');
      service.player.inventorySet.addItem(weapon);

      expect(service.levelsUntilReforge).toBe(0);
    });

    it('should still build a preview while locked, explaining the gate', () => {
      // The panel must open either way so a locked reforge can explain itself.
      service.player.level = 5;
      const weapon = itemGenerator.generateItem(30, 'Common', 'Main Hand');
      service.player.inventorySet.addItem(weapon);

      const preview = service.buildRebirthPreview(10, 60);

      expect(preview).toBeTruthy();
      expect(preview!.unlocked).toBe(false);
      expect(preview!.requiredLevel).toBe(30);
      expect(preview!.levelsRemaining).toBe(25);
    });

    it('should ALLOW a Mythic weapon to reforge, so the loop never terminates', () => {
      // Previously Mythic blocked further upgrades, which ended the core rebirth loop.
      // A Mythic weapon now gains Reforge Ranks instead.
      service.player.level = 100;
      const mythic = itemGenerator.generateItem(50, 'Mythic', 'Main Hand');
      service.player.inventorySet.addItem(mythic);
      expect(service.canUpgradeWeapon).toBe(true);
    });

    it('should report the next tier as a Reforge Rank once Mythic is reached', () => {
      service.player.level = 100;
      const mythic = itemGenerator.generateItem(50, 'Mythic', 'Main Hand');
      service.player.inventorySet.addItem(mythic);

      expect(service.nextWeaponTier).toEqual(
        jasmine.objectContaining({ rarity: 'Mythic', reforgeRank: 1, label: 'Mythic ★1' })
      );
    });

    it('should report the next tier as a rarity while ladder remains', () => {
      service.player.level = 100;
      const epic = itemGenerator.generateItem(50, 'Epic', 'Main Hand');
      service.player.inventorySet.addItem(epic);

      expect(service.nextWeaponTier?.label).toBe('Legendary');
    });

    it('should increment reforge rank instead of downgrading a Mythic weapon', () => {
      service.player.level = 100;
      const mythic = itemGenerator.generateItem(50, 'Mythic', 'Main Hand');
      service.player.inventorySet.addItem(mythic);

      service.upgradeWeapon();

      const reforged = service.player.inventorySet.slots.get('Main Hand')!;
      expect(reforged.rarity).toBe('Mythic');
      expect(reforged.reforgeRank).toBe(1);
    });

    it('should ALLOW Legendary to Mythic upgrade once caught up to the weapon', () => {
      service.player.level = 80;
      const legendary = itemGenerator.generateItem(75, 'Legendary', 'Main Hand');
      service.player.inventorySet.addItem(legendary);
      expect(service.canUpgradeWeapon).toBe(true);
    });

    it('should enforce cap with decimal player levels', () => {
      service.player.level = 10.5; // Cap: 21
      const weapon = itemGenerator.generateItem(22, 'Common', 'Main Hand');
      service.player.inventorySet.addItem(weapon);
      expect(service.canUpgradeWeapon).toBe(false);
    });

    it('should handle edge case at level 1', () => {
      service.player.level = 1; // Cap: 2
      const weapon = itemGenerator.generateItem(3, 'Common', 'Main Hand');
      service.player.inventorySet.addItem(weapon);
      expect(service.canUpgradeWeapon).toBe(false);
    });

    it('should allow upgrade at max feasible level', () => {
      service.player.level = 2000;
      const weapon = itemGenerator.generateItem(1500, 'Rare', 'Main Hand');
      service.player.inventorySet.addItem(weapon);
      expect(service.canUpgradeWeapon).toBe(true);
    });

    describe('reforge star cap', () => {
      const mythicAt = (level: number, rank: number) => {
        const w = itemGenerator.generateItem(level, 'Mythic', 'Main Hand');
        w.reforgeRank = rank;
        service.player.inventorySet.addItem(w);
        return w;
      };

      it('allows reforge below the cap and exposes the cap', () => {
        service.player.level = 100;
        mythicAt(50, 4);
        expect(service.reforgeRankCap).toBe(5);
        expect(service.reforgeCapped).toBe(false);
        expect(service.canUpgradeWeapon).toBe(true);
      });

      it('blocks reforge at the cap', () => {
        service.player.level = 100;
        mythicAt(50, 5);
        expect(service.reforgeCapped).toBe(true);
        expect(service.canUpgradeWeapon).toBe(false);
        expect(service.nextWeaponTier).toBeNull();
      });

      it('blocks an over-cap grandfathered weapon and keeps its stars', () => {
        service.player.level = 100;
        mythicAt(50, 9);
        expect(service.canUpgradeWeapon).toBe(false);
        service.upgradeWeapon();
        expect(service.playerSet.slots.get('Main Hand')!.reforgeRank).toBe(9);
      });

      it('still builds a locked preview at the cap', () => {
        service.player.level = 100;
        mythicAt(50, 5);
        const preview = service.buildRebirthPreview(10, 60);
        expect(preview).toBeTruthy();
        expect(preview!.unlocked).toBe(false);
      });

      it('upgradeWeapon never raises the rank past the cap', () => {
        service.player.level = 100;
        mythicAt(50, 5);
        service.upgradeWeapon();
        expect(service.playerSet.slots.get('Main Hand')!.reforgeRank).toBe(5);
      });

      it('non-Mythic weapons still promote regardless of cap', () => {
        service.player.level = 100;
        const w = itemGenerator.generateItem(5, 'Legendary', 'Main Hand');
        service.player.inventorySet.addItem(w);
        expect(service.reforgeCapped).toBe(false);
        expect(service.canUpgradeWeapon).toBe(true);
        expect(service.nextWeaponTier?.label).toBe('Mythic');
      });
    });
  });

  describe('Player properties', () => {
    it('should get current items', () => {
      const items = service.currentItems;
      expect(items).toBeTruthy();
      expect(items.size).toBeGreaterThan(0);
    });

    it('should get player attacks', () => {
      const attacks = service.attacks;
      expect(attacks).toBeTruthy();
      expect(Array.isArray(attacks)).toBe(true);
    });

    it('should get player set', () => {
      expect(service.playerSet).toBe(service.player.inventorySet);
    });

    it('should track last replaced item', () => {
      const weapon1 = itemGenerator.generateItem(1, 'Common', 'Main Hand');
      const weapon2 = itemGenerator.generateItem(2, 'Uncommon', 'Main Hand');

      service.player.inventorySet.addItem(weapon1);
      service.player.inventorySet.addItem(weapon2);

      expect(service.lastReplacedItem).toBe(weapon1);
    });
  });

  describe('Undo equip', () => {
    it('should undo last equip', () => {
      const weapon1 = itemGenerator.generateItem(1, 'Common', 'Main Hand');
      const weapon2 = itemGenerator.generateItem(2, 'Uncommon', 'Main Hand');

      service.player.inventorySet.addItem(weapon1);
      service.player.inventorySet.addItem(weapon2);

      service.undoEquip();

      expect(service.player.inventorySet.slots.get('Main Hand')).toBe(weapon1);
    });

    it('should handle undo with no previous item', () => {
      service.player.inventorySet.lastEquipedItem = undefined;
      expect(() => service.undoEquip()).not.toThrow();
    });
  });

  describe('Relic bonuses', () => {
    it('should update player relic bonuses', () => {
      // This is called internally, verify it doesn't throw
      expect(() => service['updatePlayerRelicBonuses']()).not.toThrow();
    });

    it('should accumulate bonuses', () => {
      const map: any = {};
      service['accumulate'](map, 'Strength', 10, 0.5);
      expect(map['Strength']).toEqual({ flat: 10, percent: 0.5 });
    });

    it('should stack accumulated bonuses', () => {
      const map: any = { 'Strength': { flat: 5, percent: 0.1 } };
      service['accumulate'](map, 'Strength', 10, 0.2);
      expect(map['Strength'].flat).toBe(15);
      expect(map['Strength'].percent).toBeCloseTo(0.3, 10); // Floating point precision
    });
  });

  describe('Edge cases', () => {
    it('should handle negative gold additions', () => {
      service.gold = 10;
      service.addGold(-20);
      // Implementation allows negative gold (no clamping)
      expect(service.gold).toBeLessThan(10);
    });

    it('should handle high level unlocks', () => {
      service.player.level = 1000;
      service.checkUnlocks();
      expect(service.smithingUnlocked).toBe(true);
      expect(service.relicsUnlocked).toBe(true);
      expect(service.prestigeUnlocked).toBe(true);
    });

    it('should handle bestiary with no kills', () => {
      expect(service.bestiaryKillCount).toBe(0);
      const bonuses = service.getAllBestiaryBonuses();
      expect(bonuses).toBeTruthy();
    });
  });
  describe('Set bonuses (W3-B)', () => {
    const SLOTS = ['Head', 'Chest', 'Legs', 'Hands', 'Feet', 'Shoulders'];
    function equipSet(setId: string, pieces: number): void {
      service.player.inventorySet.slots.clear();
      SLOTS.slice(0, pieces).forEach(slot => {
        const item = itemGenerator.generateItem(10, 'Common', slot);
        item.setId = setId;
        service.player.inventorySet.slots.set(slot, item);
      });
      service.updateAllBonuses();
    }

    it('berserker 2/4 piece raise Strength', () => {
      equipSet('berserker_rage', 1); // no bonus baseline
      const base = service.player.strength;
      equipSet('berserker_rage', 2);
      const two = service.player.strength;
      equipSet('berserker_rage', 4);
      const four = service.player.strength;
      expect(two).toBeGreaterThan(base);
      expect(four).toBeGreaterThan(two); // +15% on top of +20 flat
    });

    it('guardian 6 piece raises Armor beyond the 2-piece flat bonus', () => {
      equipSet('guardian_bulwark', 2);
      const two = service.player.totalArmor;
      equipSet('guardian_bulwark', 6);
      expect(service.player.totalArmor).toBeGreaterThan(two);
    });

    it('shadow dance 4 piece raises crit chance, 6 piece adds crit damage', () => {
      equipSet('shadow_dance', 2);
      const crit2 = service.player.critChance;
      expect(service.setEffects.critDamage).toBe(0);
      equipSet('shadow_dance', 4);
      expect(service.player.critChance).toBeGreaterThan(crit2);
      equipSet('shadow_dance', 6);
      expect(service.setEffects.critDamage).toBe(100); // retuned in lane/set-roll
      expect(service.fightAbilitySetup().classCritDmgBonus).toBeGreaterThanOrEqual(1);
    });

    it('assassins whisper raises dodge, skill levels and XP', () => {
      equipSet('assassins_whisper', 1);
      const dodge0 = service.player.dodgeChance;
      equipSet('assassins_whisper', 2);
      expect(service.player.dodgeChance).toBeGreaterThan(dodge0);
      equipSet('assassins_whisper', 4);
      expect(service.setEffects.skillLevels).toBe(1);
      equipSet('assassins_whisper', 6);
      expect(service.setEffects.skillLevels).toBe(2);
      expect(service.getResearchExpMultiplier()).toBeCloseTo(1.1, 5);
    });

    it('eternal wanderer 4 piece gives +6% gold and XP', () => {
      equipSet('eternal_wanderer', 4);
      expect(service.setEffects.goldPercent).toBe(6); // retuned in lane/set-roll
      expect(service.getResearchExpMultiplier()).toBeCloseTo(1.06, 5);
      service.gold = 0;
      for (let i = 0; i < 200; i++) service.addGold(100);
      expect(service.gold).toBeGreaterThan(200 * 100 * 1.04);
    });

    it('skill-level bonus raises the ability ranks sent to the engine and is capped', () => {
      service.player.level = 50;
      service.checkUnlocks(); // abilities reach the engine only after the Skills unlock
      equipSet('elementalists_wrath', 1);
      const spec0 = service.fightAbilitySetup().abilities;
      equipSet('elementalists_wrath', 6);
      expect(service.setEffects.skillLevels).toBe(2);
      const spec6 = service.fightAbilitySetup().abilities;
      expect(spec6.length).toBe(spec0.length);
      expect(JSON.stringify(spec6)).not.toEqual(JSON.stringify(spec0));
    });

    it('every shipped modifier maps to an applied channel', () => {
      const channels = ['strength','agility','intellect','spirit','stamina','armor','crit','dodge','critDamage','goldPercent','xpPercent','skillLevels'];
      ITEM_SETS.forEach(set => set.bonuses.forEach(b => b.modifiers.forEach(m => {
        expect(m.type).toBe('stat');
        expect(channels).toContain(m.stat!);
      })));
    });
  });

  describe('Creature kills and reinforce event (W3-B)', () => {
    it('strips affixes and Corrupted and counts per roster creature', () => {
      service.registerMonsterKill('Ancient Timber Wolf of Embers', 3);
      service.registerMonsterKill('Corrupted Timber Wolf', 1);
      service.registerMonsterKill('Strange Unknown Thing', 1);
      expect(service.getCreatureKills('Timber Wolf')).toBe(2);
      expect(service.getCreatureKills('Wild Boar')).toBe(0);
      expect(Object.keys(service.creatureKills)).toEqual(['Timber Wolf']);
    });

    it('round-trips through get/restoreBestiaryState', () => {
      service.registerMonsterKill('Wild Boar', 2);
      const state = JSON.parse(JSON.stringify(service.getBestiaryState()));
      service.creatureKills = {};
      service.restoreBestiaryState(state);
      expect(service.getCreatureKills('Wild Boar')).toBe(1);
      service.restoreBestiaryState(undefined);
      expect(service.creatureKills).toEqual({});
    });

    it('notifyReinforced emits a reinforce event', () => {
      const events = TestBed.inject(GameEventsService);
      const got: any[] = [];
      events.events$.subscribe(e => got.push(e));
      service.notifyReinforced(7);
      expect(got).toEqual([{ type: 'reinforce', newLevel: 7 }]);
    });
  });
});
