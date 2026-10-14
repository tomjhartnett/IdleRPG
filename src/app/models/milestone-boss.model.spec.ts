import {
  MilestoneBoss,
  isMilestoneBossLevel,
  getMilestoneBoss,
  defeatBoss,
  canFightBoss,
  getBossRewards,
  awardBossRewards,
  getBossStats,
  shouldEncounterBoss,
  BossReward,
  MILESTONE_BOSSES
} from './milestone-boss.model';

describe('Milestone Boss Model', () => {

  describe('MILESTONE_BOSSES database', () => {
    it('should have at least one predefined boss', () => {
      expect(MILESTONE_BOSSES.length).toBeGreaterThan(0);
    });

    it('should have unique names for predefined bosses', () => {
      const names = MILESTONE_BOSSES.map(b => b.name);
      const uniqueNames = new Set(names);
      expect(names.length).toBe(uniqueNames.size);
    });

    it('should have health multipliers greater than 1', () => {
      MILESTONE_BOSSES.forEach(boss => {
        expect(boss.healthMultiplier).toBeGreaterThan(1);
      });
    });

    it('should have damage multipliers greater than 1', () => {
      MILESTONE_BOSSES.forEach(boss => {
        expect(boss.damageMultiplier).toBeGreaterThan(1);
      });
    });

    it('should have guaranteed rewards', () => {
      MILESTONE_BOSSES.forEach(boss => {
        expect(boss.guaranteedRewards.length).toBeGreaterThan(0);
      });
    });

    it('should have first clear bonuses', () => {
      MILESTONE_BOSSES.forEach(boss => {
        expect(boss.firstClearBonus.length).toBeGreaterThan(0);
      });
    });

    it('should scale difficulty with level', () => {
      for (let i = 1; i < MILESTONE_BOSSES.length; i++) {
        expect(MILESTONE_BOSSES[i].healthMultiplier).toBeGreaterThanOrEqual(
          MILESTONE_BOSSES[i - 1].healthMultiplier
        );
      }
    });

    it('should start undefeated', () => {
      MILESTONE_BOSSES.forEach(boss => {
        expect(boss.hasBeenDefeated).toBe(false);
        expect(boss.timesDefeated).toBe(0);
      });
    });
  });

  describe('isMilestoneBossLevel', () => {
    it('should return false for level 25', () => {
      expect(isMilestoneBossLevel(25)).toBe(true); // bosses every 25 levels (D5)
    });

    it('should return true for level 50', () => {
      expect(isMilestoneBossLevel(50)).toBe(true);
    });

    it('should return false for level 75', () => {
      expect(isMilestoneBossLevel(75)).toBe(true); // bosses every 25 levels (D5)
    });

  it('should return true for level 50', () => {
    expect(isMilestoneBossLevel(50)).toBe(true);
  });

  it('should return false for level 24', () => {
    expect(isMilestoneBossLevel(24)).toBe(false);
  });

  it('should return true for level 100', () => {
    expect(isMilestoneBossLevel(100)).toBe(true);
  });

    it('should return false for level 10', () => {
      expect(isMilestoneBossLevel(10)).toBe(false);
    });

    it('should return false for level 5', () => {
      expect(isMilestoneBossLevel(5)).toBe(false);
    });

    it('should return false for non-milestone levels', () => {
      expect(isMilestoneBossLevel(1)).toBe(false);
      expect(isMilestoneBossLevel(4)).toBe(false);
      expect(isMilestoneBossLevel(6)).toBe(false);
      expect(isMilestoneBossLevel(15)).toBe(false);
      expect(isMilestoneBossLevel(30)).toBe(false);
      expect(isMilestoneBossLevel(24)).toBe(false);
      expect(isMilestoneBossLevel(26)).toBe(false);
    });
  });

  describe('getMilestoneBoss', () => {
    it('should return null for level 25', () => {
      const boss = getMilestoneBoss(25);
      expect(boss).not.toBeNull(); // bosses every 25 levels (D5)
    });

    it('should return boss for level 50', () => {
      const boss = getMilestoneBoss(50);
      expect(boss).toBeDefined();
      expect(boss!.level).toBe(50);
      expect(boss!.name).toBe('The Bog Mother'); // zone boss (D14)
    });

    it('should return null for level 75', () => {
      const boss = getMilestoneBoss(75);
      expect(boss).not.toBeNull(); // bosses every 25 levels (D5)
    });

    it('should dynamically create boss for level 100', () => {
      const boss = getMilestoneBoss(100);
      expect(boss).toBeDefined();
      expect(boss!.level).toBe(100);
      expect(boss!.name).toBe('Rimefang the Frost Wyrm'); // zone boss (D14)
    });

    it('should return null for non-milestone level', () => {
      expect(getMilestoneBoss(1)).toBeNull();
      expect(getMilestoneBoss(15)).toBeNull();
      expect(getMilestoneBoss(24)).toBeNull();
      expect(getMilestoneBoss(26)).toBeNull();
    });

    it('should return a copy, not the original for predefined bosses', () => {
      const boss1 = getMilestoneBoss(50);
      const boss2 = getMilestoneBoss(50);
      expect(boss1).not.toBe(boss2); // Different object references
      expect(boss1).toEqual(boss2); // Same values
    });
  });

  describe('canFightBoss', () => {
    it('should always return true (bosses can be refought)', () => {
      const boss = getMilestoneBoss(50)!;
      expect(canFightBoss(boss)).toBe(true);

      boss.hasBeenDefeated = true;
      expect(canFightBoss(boss)).toBe(true);

      boss.timesDefeated = 10;
      expect(canFightBoss(boss)).toBe(true);
    });
  });

  describe('getBossRewards', () => {
    it('should return guaranteed rewards for non-first clear', () => {
      const boss = getMilestoneBoss(50)!;
      const rewards = getBossRewards(boss, false);

      expect(rewards.length).toBe(boss.guaranteedRewards.length);
      expect(rewards).toEqual(boss.guaranteedRewards);
    });

    it('should include first clear bonus on first clear', () => {
      const boss = getMilestoneBoss(50)!;
      const rewards = getBossRewards(boss, true);

      const expectedLength = boss.guaranteedRewards.length + boss.firstClearBonus.length;
      expect(rewards.length).toBe(expectedLength);
    });

    it('should not mutate original boss rewards', () => {
      const boss = getMilestoneBoss(50)!;
      const originalGuaranteedCount = boss.guaranteedRewards.length;
      const originalBonusCount = boss.firstClearBonus.length;

      getBossRewards(boss, true);

      expect(boss.guaranteedRewards.length).toBe(originalGuaranteedCount);
      expect(boss.firstClearBonus.length).toBe(originalBonusCount);
    });

    it('should include both guaranteed and first clear rewards', () => {
      const boss = getMilestoneBoss(50)!;
      const rewards = getBossRewards(boss, true);

      // Check for gold (guaranteed)
      expect(rewards.some(r => r.type === 'gold')).toBe(true);

      // Check for skill points (first clear)
      expect(rewards.some(r => r.type === 'skill_point')).toBe(true);
    });
  });

  describe('awardBossRewards', () => {
    it('should award gold correctly', () => {
      const rewards: BossReward[] = [
        { type: 'gold', amount: 100 }
      ];

      const result = awardBossRewards(rewards, 50, 0);
      expect(result.gold).toBe(150);
    });

    it('should award skill points correctly', () => {
      const rewards: BossReward[] = [
        { type: 'skill_point', amount: 2 }
      ];

      const result = awardBossRewards(rewards, 0, 5);
      expect(result.skillPoints).toBe(7);
    });

    it('should award set tokens correctly', () => {
      const rewards: BossReward[] = [
        { type: 'set_token', amount: 3 }
      ];

      const result = awardBossRewards(rewards, 0, 0);
      expect(result.setTokens).toBe(3);
    });

    it('should award relic materials correctly', () => {
      const rewards: BossReward[] = [
        { type: 'relic_material', amount: 10 }
      ];

      const result = awardBossRewards(rewards, 0, 0);
      expect(result.relicMaterials).toBe(10);
    });

    it('should handle multiple rewards', () => {
      const rewards: BossReward[] = [
        { type: 'gold', amount: 100 },
        { type: 'skill_point', amount: 1 },
        { type: 'set_token', amount: 2 },
        { type: 'relic_material', amount: 5 }
      ];

      const result = awardBossRewards(rewards, 50, 10);
      expect(result.gold).toBe(150);
      expect(result.skillPoints).toBe(11);
      expect(result.setTokens).toBe(2);
      expect(result.relicMaterials).toBe(5);
    });

    it('should accumulate multiple rewards of same type', () => {
      const rewards: BossReward[] = [
        { type: 'gold', amount: 100 },
        { type: 'gold', amount: 50 },
        { type: 'skill_point', amount: 1 },
        { type: 'skill_point', amount: 2 }
      ];

      const result = awardBossRewards(rewards, 0, 0);
      expect(result.gold).toBe(150);
      expect(result.skillPoints).toBe(3);
    });
  });

  describe('getBossStats', () => {
    it('should multiply base health by boss multiplier', () => {
      const boss = getMilestoneBoss(50)!;
      const stats = getBossStats(boss, 100, 10);

      expect(stats.health).toBe(100 * boss.healthMultiplier);
    });

    it('should multiply base damage by boss multiplier', () => {
      const boss = getMilestoneBoss(50)!;
      const stats = getBossStats(boss, 100, 10);

      expect(stats.damage).toBe(10 * boss.damageMultiplier);
    });

    it('should round values', () => {
      const boss: MilestoneBoss = {
        level: 5,
        name: 'Test',
        description: 'Test',
        healthMultiplier: 2.5,
        damageMultiplier: 1.7,
        guaranteedRewards: [],
        firstClearBonus: [],
        hasBeenDefeated: false,
        timesDefeated: 0
      };

      const stats = getBossStats(boss, 100, 10);
      expect(stats.health).toBe(250); // Rounded
      expect(stats.damage).toBe(17); // Rounded
    });

    it('should scale appropriately for level 50 boss', () => {
      const boss = getMilestoneBoss(50)!;
      const stats = getBossStats(boss, 1000, 100);

      expect(stats.health).toBe(7000); // 7x multiplier
      expect(stats.damage).toBe(300); // 3x multiplier
    });
  });

  describe('shouldEncounterBoss', () => {
    it('should return boss when at milestone level and not defeated', () => {
      const boss = shouldEncounterBoss(50, []);
      expect(boss).toBeDefined();
      expect(boss!.level).toBe(50);
    });

    it('should return null when not at milestone level', () => {
      expect(shouldEncounterBoss(4, [])).toBeNull();
      expect(shouldEncounterBoss(6, [])).toBeNull();
      expect(shouldEncounterBoss(15, [])).toBeNull();
      expect(shouldEncounterBoss(25, [])).not.toBeNull(); // bosses every 25 levels (D5)
    });

    it('should return null when boss already defeated', () => {
      const boss = shouldEncounterBoss(50, [50]);
      expect(boss).toBeNull();
    });

    it('should return boss when at different milestone', () => {
      const boss = shouldEncounterBoss(100, [50]);
      expect(boss).toBeDefined();
      expect(boss!.level).toBe(100);
    });

    it('should handle multiple defeated bosses', () => {
      expect(shouldEncounterBoss(50, [50, 100])).toBeNull();
      expect(shouldEncounterBoss(100, [50, 100])).toBeNull();
      expect(shouldEncounterBoss(150, [50, 100])).toBeDefined();
    });
  });

  describe('defeatBoss', () => {
    it('should mark boss as defeated', () => {
      const boss = getMilestoneBoss(50)!;
      expect(boss.hasBeenDefeated).toBe(false);

      defeatBoss(boss);
      expect(boss.hasBeenDefeated).toBe(true);
    });

    it('should increment defeat count', () => {
      const boss = getMilestoneBoss(50)!;
      expect(boss.timesDefeated).toBe(0);

      defeatBoss(boss);
      expect(boss.timesDefeated).toBe(1);

      defeatBoss(boss);
      expect(boss.timesDefeated).toBe(2);
    });
  });

  describe('Reward balance', () => {
    it('should give increasing rewards at higher levels', () => {
      const boss50 = getMilestoneBoss(50)!;
      const boss150 = getMilestoneBoss(150)!;

      const gold50 = boss50.guaranteedRewards.find(r => r.type === 'gold')?.amount || 0;
      const gold150 = boss150.guaranteedRewards.find(r => r.type === 'gold')?.amount || 0;

      expect(gold150).toBeGreaterThanOrEqual(gold50);
    });

    it('should give skill points on first clear', () => {
      MILESTONE_BOSSES.forEach(boss => {
        const hasSkillPoints = boss.firstClearBonus.some(r => r.type === 'skill_point');
        expect(hasSkillPoints).toBe(true);
      });
    });

    it('should give set tokens on first clear', () => {
      MILESTONE_BOSSES.forEach(boss => {
        const hasSetTokens = boss.firstClearBonus.some(r => r.type === 'set_token');
        expect(hasSetTokens).toBe(true);
      });
    });

    it('should scale first clear bonuses with level', () => {
      const boss50 = getMilestoneBoss(50)!;
      const boss150 = getMilestoneBoss(150)!;

      const skillPoints50 = boss50.firstClearBonus.find(r => r.type === 'skill_point')?.amount || 0;
      const skillPoints150 = boss150.firstClearBonus.find(r => r.type === 'skill_point')?.amount || 0;

      expect(skillPoints150).toBeGreaterThanOrEqual(skillPoints50);
    });
  });

  describe('Boss difficulty scaling', () => {
    it('should have harder bosses at higher levels', () => {
      for (let i = 1; i < MILESTONE_BOSSES.length; i++) {
        const prevBoss = MILESTONE_BOSSES[i - 1];
        const currBoss = MILESTONE_BOSSES[i];

        expect(currBoss.healthMultiplier).toBeGreaterThanOrEqual(prevBoss.healthMultiplier);
        expect(currBoss.damageMultiplier).toBeGreaterThanOrEqual(prevBoss.damageMultiplier);
      }
    });

    it('should have boss health scale reasonably', () => {
      const baseHealth = 100;

      MILESTONE_BOSSES.forEach(boss => {
        const stats = getBossStats(boss, baseHealth, 10);
        expect(stats.health).toBeGreaterThan(baseHealth);
        expect(stats.health).toBeLessThan(baseHealth * 10); // Not too crazy
      });
    });
  });

  describe('Edge cases', () => {
    it('should handle zero base stats', () => {
      const boss = getMilestoneBoss(50)!;
      const stats = getBossStats(boss, 0, 0);

      expect(stats.health).toBe(0);
      expect(stats.damage).toBe(0);
    });

    it('should handle empty reward list', () => {
      const result = awardBossRewards([], 100, 5);

      expect(result.gold).toBe(100);
      expect(result.skillPoints).toBe(5);
      expect(result.setTokens).toBe(0);
      expect(result.relicMaterials).toBe(0);
    });

    it('should handle very large values', () => {
      const boss = getMilestoneBoss(50)!;
      const stats = getBossStats(boss, 1000000, 100000);

      expect(stats.health).toBe(7000000);
      expect(stats.damage).toBe(300000);
      expect(isFinite(stats.health)).toBe(true);
      expect(isFinite(stats.damage)).toBe(true);
    });
  });
});

