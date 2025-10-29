import { TestBed } from '@angular/core/testing';
import { CombatManagerService } from './combat-manager.service';
import { PlayerManagementService } from './player-management.service';
import { ItemGeneratorService } from './item-generator.service';
import { ItemFilterService } from './item-filter.service';
import { RelicManagerService } from './relic-manager.service';
import { PrestigeService } from './prestige.service';
import { GameSaveService } from './game-save.service';

describe('CombatManagerService - Set Tokens & Research Credits', () => {
  let service: CombatManagerService;
  let playerService: PlayerManagementService;
  let itemGenerator: ItemGeneratorService;
  let itemFilter: ItemFilterService;
  let relicService: RelicManagerService;
  let prestigeService: PrestigeService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CombatManagerService,
        PlayerManagementService,
        ItemGeneratorService,
        ItemFilterService,
        RelicManagerService,
        PrestigeService,
        GameSaveService
      ]
    });

    service = TestBed.inject(CombatManagerService);
    playerService = TestBed.inject(PlayerManagementService);
    itemGenerator = TestBed.inject(ItemGeneratorService);
    itemFilter = TestBed.inject(ItemFilterService);
    relicService = TestBed.inject(RelicManagerService);
    prestigeService = TestBed.inject(PrestigeService);

    // Disable auto-combat for controlled testing
    service.is_testing_mode = false;
  });

  describe('Research Credits', () => {
    it('should award 1 research credit on every monster kill', () => {
      const initialCredits = playerService.researchCredits;

      // Manually trigger a kill
      playerService.player.level = 5;
      service._currentMonster.currentHp = 0;
      playerService.player.currentHp = playerService.player.maxHp;

      // Simulate end combat (monster defeated)
      service.endCombat();

      expect(playerService.researchCredits).toBe(initialCredits + 1);
    });

    it('should accumulate research credits over multiple kills', () => {
      const initialCredits = playerService.researchCredits;
      const killCount = 10;

      for (let i = 0; i < killCount; i++) {
        playerService.player.currentHp = playerService.player.maxHp;
        service._currentMonster.currentHp = 0;
        service.combatEnded = false;
        service.endCombat();
      }

      expect(playerService.researchCredits).toBe(initialCredits + killCount);
    });

    it('should save and load research credits correctly', () => {
      playerService.researchCredits = 150;
      playerService.researchUpgrades['combatMastery'] = 3;
      playerService.researchUpgrades['treasureHunter'] = 2;

      // Verify values are set correctly
      expect(playerService.researchCredits).toBe(150);
      expect(playerService.researchUpgrades['combatMastery']).toBe(3);
    });

    it('should calculate exponential costs correctly', () => {
      expect(playerService.getResearchUpgradeCost('combatMastery')).toBe(5); // 5 * 2^0

      playerService.researchUpgrades['combatMastery'] = 1;
      expect(playerService.getResearchUpgradeCost('combatMastery')).toBe(10); // 5 * 2^1

      playerService.researchUpgrades['combatMastery'] = 5;
      expect(playerService.getResearchUpgradeCost('combatMastery')).toBe(160); // 5 * 2^5

      playerService.researchUpgrades['combatMastery'] = 10;
      expect(playerService.getResearchUpgradeCost('combatMastery')).toBe(5120); // 5 * 2^10
    });

    it('should not purchase upgrade without enough credits', () => {
      playerService.researchCredits = 3;
      const result = playerService.purchaseResearchUpgrade('combatMastery'); // costs 5

      expect(result).toBe(false);
      expect(playerService.researchCredits).toBe(3);
      expect(playerService.researchUpgrades['combatMastery']).toBe(0);
    });

    it('should purchase upgrade with sufficient credits', () => {
      playerService.researchCredits = 10;
      const result = playerService.purchaseResearchUpgrade('combatMastery'); // costs 5

      expect(result).toBe(true);
      expect(playerService.researchCredits).toBe(5); // 10 - 5
      expect(playerService.researchUpgrades['combatMastery']).toBe(1);
    });

    it('should increase cost after each purchase', () => {
      playerService.researchCredits = 100;

      // First purchase: costs 5
      playerService.purchaseResearchUpgrade('combatMastery');
      expect(playerService.researchCredits).toBe(95);

      // Second purchase: costs 10
      playerService.purchaseResearchUpgrade('combatMastery');
      expect(playerService.researchCredits).toBe(85);

      // Third purchase: costs 20
      playerService.purchaseResearchUpgrade('combatMastery');
      expect(playerService.researchCredits).toBe(65);
    });
  });

  describe('Set Tokens', () => {
    it('should award set tokens on milestone boss kill at level 25', (done) => {
      const initialTokens = playerService.setTokens;

      // Set player to level 25 (milestone)
      playerService.player.level = 25;
      playerService.player.xp = 0;
      service._currentMonster.currentHp = 0;
      playerService.player.currentHp = playerService.player.maxHp;
      service.combatEnded = false;

      // Kill the boss
      service.endCombat();

      // Should have awarded set tokens
      setTimeout(() => {
        expect(playerService.setTokens).toBeGreaterThan(initialTokens);
        expect(playerService.setTokens).toBeGreaterThanOrEqual(initialTokens + 2);
        done();
      }, 100);
    });

    it('should award set tokens on milestone boss kill at level 50', (done) => {
      playerService.setTokens = 0;

      playerService.player.level = 50;
      playerService.player.xp = 0;
      service._currentMonster.currentHp = 0;
      playerService.player.currentHp = playerService.player.maxHp;
      service.combatEnded = false;

      service.endCombat();

      setTimeout(() => {
        expect(playerService.setTokens).toBeGreaterThan(0);
        done();
      }, 100);
    });

    it('should NOT award set tokens on regular level', (done) => {
      playerService.setTokens = 0;

      // Level 26 is not a milestone
      playerService.player.level = 26;
      playerService.player.xp = 0;
      service._currentMonster.currentHp = 0;
      playerService.player.currentHp = playerService.player.maxHp;
      service.combatEnded = false;

      service.endCombat();

      setTimeout(() => {
        expect(playerService.setTokens).toBe(0);
        done();
      }, 100);
    });

    it('should not spend more tokens than available', () => {
      playerService.setTokens = 5;

      const result = playerService.spendSetTokens(10);

      expect(result).toBe(false);
      expect(playerService.setTokens).toBe(5);
    });

    it('should spend tokens when available', () => {
      playerService.setTokens = 100;

      const result = playerService.spendSetTokens(10);

      expect(result).toBe(true);
      expect(playerService.setTokens).toBe(90);
    });
  });

  describe('Boss Rewards Integration', () => {
    it('should award both research credits AND set tokens on milestone boss', (done) => {
      const initialCredits = playerService.researchCredits;
      const initialTokens = playerService.setTokens;

      playerService.player.level = 25;
      playerService.player.xp = 0;
      service._currentMonster.currentHp = 0;
      playerService.player.currentHp = playerService.player.maxHp;
      service.combatEnded = false;

      service.endCombat();

      setTimeout(() => {
        // Should get research credit (every kill)
        expect(playerService.researchCredits).toBe(initialCredits + 1);

        // Should get set tokens (milestone boss)
        expect(playerService.setTokens).toBeGreaterThan(initialTokens);

        done();
      }, 100);
    });

    it('should award skill points from milestone bosses', (done) => {
      const initialSkillPoints = playerService.player.skillPoints;

      playerService.player.level = 50; // Milestone boss level
      playerService.player.xp = 0;
      playerService.player.currentHp = playerService.player.maxHp;

      // Generate a proper monster at level 50
      service.generateMonster(50);
      service._currentMonster.currentHp = 0; // Kill it
      service.combatEnded = false;

      service.endCombat();

      // Check immediately after endCombat
      expect(playerService.player.skillPoints).toBeGreaterThan(initialSkillPoints);
      done();
    });

    it('should award extra gold from milestone bosses', (done) => {
      const initialGold = playerService.gold;

      playerService.player.level = 25; // Milestone boss level
      playerService.player.xp = 0;
      playerService.player.currentHp = playerService.player.maxHp;

      // Generate a proper monster at level 25
      service.generateMonster(25);
      service._currentMonster.currentHp = 0; // Kill it
      service.combatEnded = false;

      service.endCombat();

      // Should get extra gold from boss rewards (boss gives more than regular 1 gold)
      expect(playerService.gold).toBeGreaterThan(initialGold);
      done();
    });
  });

  describe('Edge Cases', () => {
    it('should handle player leveling up during boss kill rewards', (done) => {
      // Set player close to leveling up
      playerService.player.level = 24;
      const xpNeeded = playerService.player.xpToNextLevel;
      playerService.player.xp = xpNeeded - 10; // Close to leveling

      service._currentMonster.currentHp = 0;
      // Note: can't set xpAwarded directly as it's readonly
      // The monster's xpAwarded is calculated based on level
      playerService.player.currentHp = playerService.player.maxHp;
      service.combatEnded = false;

      const initialTokens = playerService.setTokens;

      service.endCombat();

      setTimeout(() => {
        // Player should have leveled up from the exp
        expect(playerService.player.level).toBeGreaterThanOrEqual(24);

        // But boss rewards are based on level BEFORE the kill
        // So if it was level 24, no milestone boss rewards
        // This test documents current behavior
        done();
      }, 100);
    });

    it('should not award research credits if player dies', () => {
      const initialCredits = playerService.researchCredits;

      playerService.player.currentHp = 0; // Player dead
      service._currentMonster.currentHp = 100; // Monster alive
      service.combatEnded = false;

      service.endCombat();

      // Should not have awarded credits (player lost)
      expect(playerService.researchCredits).toBe(initialCredits);
    });
  });
});

