import {
  ResearchBank,
  ResearchUpgrade,
  createResearchBank,
  isNewDay,
  updateDailyLimit,
  canSpendCredits,
  getUpgradeCost,
  purchaseUpgrade,
  getTotalBonus,
  getAllBonuses,
  calculateExcessCredits,
  validateResearchBank,
  getUpgradeSummary,
  DAILY_SPEND_LIMIT,
  SPEND_COOLDOWN_MS,
  RESEARCH_UPGRADES
} from './research-bank.model';

describe('Research Bank Model', () => {

  let bank: ResearchBank;

  beforeEach(() => {
    bank = createResearchBank();
  });

  describe('createResearchBank', () => {
    it('should initialize with all upgrades at level 0', () => {
      expect(bank.upgrades.length).toBe(RESEARCH_UPGRADES.length);
      expect(bank.upgrades.every(u => u.currentLevel === 0)).toBe(true);
    });

    it('should start with 0 credits spent', () => {
      expect(bank.totalKillCreditsSpent).toBe(0);
      expect(bank.spentToday).toBe(0);
    });

    it('should set daily limit', () => {
      expect(bank.dailySpendLimit).toBe(DAILY_SPEND_LIMIT);
    });
  });

  describe('isNewDay', () => {
    it('should return false for timestamp 0', () => {
      expect(isNewDay(0)).toBe(false);
    });

    it('should return false for same day', () => {
      const now = Date.now();
      expect(isNewDay(now - 1000)).toBe(false); // 1 second ago
    });

    it('should return true for different day', () => {
      const yesterday = Date.now() - (25 * 60 * 60 * 1000); // 25 hours ago
      expect(isNewDay(yesterday)).toBe(true);
    });
  });

  describe('updateDailyLimit', () => {
    it('should reset spentToday on new day', () => {
      bank.spentToday = 50;
      bank.lastSpendTime = Date.now() - (25 * 60 * 60 * 1000); // Yesterday

      updateDailyLimit(bank);
      expect(bank.spentToday).toBe(0);
    });

    it('should not reset on same day', () => {
      bank.spentToday = 50;
      bank.lastSpendTime = Date.now();

      updateDailyLimit(bank);
      expect(bank.spentToday).toBe(50);
    });
  });

  describe('canSpendCredits', () => {
    it('should allow spending with enough credits', () => {
      const result = canSpendCredits(bank, 10, 50);
      expect(result.canSpend).toBe(true);
    });

    it('should deny spending without enough credits', () => {
      const result = canSpendCredits(bank, 10, 5);
      expect(result.canSpend).toBe(false);
      expect(result.reason).toContain('Not enough credits');
    });

    it('should enforce cooldown', () => {
      bank.lastSpendTime = Date.now() - 1000; // 1 second ago

      const result = canSpendCredits(bank, 10, 50);
      expect(result.canSpend).toBe(false);
      expect(result.reason).toContain('Cooldown');
    });

    it('should allow spending after cooldown expires', () => {
      bank.lastSpendTime = Date.now() - SPEND_COOLDOWN_MS - 1000;

      const result = canSpendCredits(bank, 10, 50);
      expect(result.canSpend).toBe(true);
    });

    it('should enforce daily limit', () => {
      bank.spentToday = 95;

      const result = canSpendCredits(bank, 10, 50);
      expect(result.canSpend).toBe(false);
      expect(result.reason).toContain('Daily limit');
    });

    it('should allow spending within daily limit', () => {
      bank.spentToday = 50;
      bank.lastSpendTime = Date.now() - SPEND_COOLDOWN_MS - 1000;

      const result = canSpendCredits(bank, 10, 50);
      expect(result.canSpend).toBe(true);
    });
  });

  describe('getUpgradeCost', () => {
    it('should calculate cost for level 0', () => {
      const upgrade = bank.upgrades[0];
      const cost = getUpgradeCost(upgrade);
      expect(cost).toBe(upgrade.costPerLevel * 1);
    });

    it('should scale cost with level', () => {
      const upgrade = bank.upgrades[0];
      upgrade.currentLevel = 2;

      const cost = getUpgradeCost(upgrade);
      expect(cost).toBe(upgrade.costPerLevel * 3);
    });

    it('should return 0 for maxed upgrade', () => {
      const upgrade = bank.upgrades[0];
      upgrade.currentLevel = upgrade.maxLevel;

      const cost = getUpgradeCost(upgrade);
      expect(cost).toBe(0);
    });
  });

  describe('purchaseUpgrade', () => {
    it('should successfully purchase upgrade', () => {
      bank.lastSpendTime = 0; // No cooldown

      const result = purchaseUpgrade(bank, 'damage_research', 100);

      expect(result.success).toBe(true);
      expect(result.creditsSpent).toBeGreaterThan(0);

      const upgrade = bank.upgrades.find(u => u.id === 'damage_research')!;
      expect(upgrade.currentLevel).toBe(1);
    });

    it('should update bank totals', () => {
      bank.lastSpendTime = 0;

      const result = purchaseUpgrade(bank, 'damage_research', 100);

      expect(bank.totalKillCreditsSpent).toBe(result.creditsSpent);
      expect(bank.spentToday).toBe(result.creditsSpent);
      expect(bank.lastSpendTime).toBeGreaterThan(0);
    });

    it('should fail for non-existent upgrade', () => {
      const result = purchaseUpgrade(bank, 'fake_upgrade', 100);

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('should fail for maxed upgrade', () => {
      const upgrade = bank.upgrades[0];
      upgrade.currentLevel = upgrade.maxLevel;

      const result = purchaseUpgrade(bank, upgrade.id, 100);

      expect(result.success).toBe(false);
      expect(result.error).toContain('maxed');
    });

    it('should fail without enough credits', () => {
      const result = purchaseUpgrade(bank, 'damage_research', 1);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Not enough credits');
    });

    it('should allow multiple purchases if cooldown passed', () => {
      // First purchase
      bank.lastSpendTime = 0;
      const result1 = purchaseUpgrade(bank, 'damage_research', 100);
      expect(result1.success).toBe(true);

      // Second purchase after cooldown
      bank.lastSpendTime = Date.now() - SPEND_COOLDOWN_MS - 1000; // Set time to past cooldown
      const result2 = purchaseUpgrade(bank, 'damage_research', 100);
      expect(result2.success).toBe(true);

      const upgrade = bank.upgrades.find(u => u.id === 'damage_research')!;
      expect(upgrade.currentLevel).toBe(2);
    });
  });

  describe('getTotalBonus', () => {
    it('should return 0 for no upgrades', () => {
      const bonus = getTotalBonus(bank, 'damage');
      expect(bonus).toBe(0);
    });

    it('should calculate bonus from single upgrade', () => {
      const upgrade = bank.upgrades.find(u => u.type === 'damage')!;
      upgrade.currentLevel = 3;

      const bonus = getTotalBonus(bank, 'damage');
      expect(bonus).toBe(3 * upgrade.bonusPerLevel);
    });

    it('should sum bonuses from multiple upgrades of same type', () => {
      bank.upgrades
        .filter(u => u.type === 'damage')
        .forEach(u => u.currentLevel = 2);

      const bonus = getTotalBonus(bank, 'damage');
      expect(bonus).toBeGreaterThan(0);
    });
  });

  describe('getAllBonuses', () => {
    it('should return all bonus types', () => {
      const bonuses = getAllBonuses(bank);

      expect(bonuses.damage).toBeDefined();
      expect(bonuses.defense).toBeDefined();
      expect(bonuses.gold).toBeDefined();
      expect(bonuses.exp).toBeDefined();
      expect(bonuses.critChance).toBeDefined();
    });

    it('should calculate correct bonuses', () => {
      bank.upgrades.find(u => u.id === 'damage_research')!.currentLevel = 5;
      bank.upgrades.find(u => u.id === 'gold_research')!.currentLevel = 3;

      const bonuses = getAllBonuses(bank);

      expect(bonuses.damage).toBe(10); // 5 * 2%
      expect(bonuses.gold).toBe(9);    // 3 * 3%
    });
  });

  describe('calculateExcessCredits', () => {
    it('should return 0 for empty bestiary', () => {
      const bestiary = new Map();
      const excess = calculateExcessCredits(bestiary, 10);
      expect(excess).toBe(0);
    });

    it('should count kills at highest level', () => {
      const bestiary = new Map([
        ['Fire', { kills: 10, highestLevel: 20 }]
      ]);

      const excess = calculateExcessCredits(bestiary, 20);
      expect(excess).toBe(10);
    });

    it('should not count kills below highest level', () => {
      const bestiary = new Map([
        ['Fire', { kills: 10, highestLevel: 15 }],
        ['Ice', { kills: 5, highestLevel: 25 }]
      ]);

      const excess = calculateExcessCredits(bestiary, 20);
      expect(excess).toBe(5); // Only Ice counts
    });

    it('should sum multiple affixes at or above threshold', () => {
      const bestiary = new Map([
        ['Fire', { kills: 10, highestLevel: 20 }],
        ['Ice', { kills: 15, highestLevel: 25 }],
        ['Lightning', { kills: 8, highestLevel: 30 }]
      ]);

      const excess = calculateExcessCredits(bestiary, 20);
      expect(excess).toBe(33); // All count
    });
  });

  describe('validateResearchBank', () => {
    it('should pass for valid bank', () => {
      const validation = validateResearchBank(bank);
      expect(validation.valid).toBe(true);
      expect(validation.errors.length).toBe(0);
    });

    it('should fail for negative upgrade level', () => {
      bank.upgrades[0].currentLevel = -1;

      const validation = validateResearchBank(bank);
      expect(validation.valid).toBe(false);
      expect(validation.errors.some(e => e.includes('negative'))).toBe(true);
    });

    it('should fail for level exceeding max', () => {
      bank.upgrades[0].currentLevel = bank.upgrades[0].maxLevel + 1;

      const validation = validateResearchBank(bank);
      expect(validation.valid).toBe(false);
      expect(validation.errors.some(e => e.includes('exceeds'))).toBe(true);
    });

    it('should fail for exceeding daily limit', () => {
      bank.spentToday = bank.dailySpendLimit + 10;

      const validation = validateResearchBank(bank);
      expect(validation.valid).toBe(false);
      expect(validation.errors.some(e => e.includes('Daily'))).toBe(true);
    });

    it('should fail for negative total spent', () => {
      bank.totalKillCreditsSpent = -10;

      const validation = validateResearchBank(bank);
      expect(validation.valid).toBe(false);
      expect(validation.errors.some(e => e.includes('negative'))).toBe(true);
    });
  });

  describe('getUpgradeSummary', () => {
    it('should calculate summary for empty bank', () => {
      const summary = getUpgradeSummary(bank);

      expect(summary.totalLevels).toBe(0);
      expect(summary.maxLevels).toBeGreaterThan(0);
      expect(summary.completionPercent).toBe(0);
      expect(summary.activeUpgrades).toBe(0);
      expect(summary.maxedUpgrades).toBe(0);
    });

    it('should count active upgrades', () => {
      bank.upgrades[0].currentLevel = 1;
      bank.upgrades[1].currentLevel = 2;

      const summary = getUpgradeSummary(bank);
      expect(summary.activeUpgrades).toBe(2);
    });

    it('should count maxed upgrades', () => {
      bank.upgrades[0].currentLevel = bank.upgrades[0].maxLevel;

      const summary = getUpgradeSummary(bank);
      expect(summary.maxedUpgrades).toBe(1);
    });

    it('should calculate completion percentage', () => {
      // Max all upgrades
      bank.upgrades.forEach(u => u.currentLevel = u.maxLevel);

      const summary = getUpgradeSummary(bank);
      expect(summary.completionPercent).toBe(100);
    });

    it('should calculate partial completion', () => {
      bank.upgrades[0].currentLevel = bank.upgrades[0].maxLevel / 2;

      const summary = getUpgradeSummary(bank);
      expect(summary.completionPercent).toBeGreaterThan(0);
      expect(summary.completionPercent).toBeLessThan(100);
    });
  });

  describe('Abuse prevention', () => {
    it('should prevent rapid spending with cooldown', () => {
      bank.lastSpendTime = 0;

      purchaseUpgrade(bank, 'damage_research', 100);

      const result = purchaseUpgrade(bank, 'gold_research', 100);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Cooldown');
    });

    it('should prevent exceeding daily limit', () => {
      bank.lastSpendTime = 0;
      bank.spentToday = DAILY_SPEND_LIMIT - 1;

      // Try to spend more than remaining
      const result = canSpendCredits(bank, 10, 100);
      expect(result.canSpend).toBe(false);
    });

    it('should reset daily limit on new day', () => {
      bank.spentToday = DAILY_SPEND_LIMIT;
      bank.lastSpendTime = Date.now() - (25 * 60 * 60 * 1000); // Yesterday

      updateDailyLimit(bank);
      expect(bank.spentToday).toBe(0);
    });
  });

  describe('Persistence scenarios', () => {
    it('should maintain upgrade levels across sessions', () => {
      bank.upgrades[0].currentLevel = 5;

      // Simulate save/load
      const saved = JSON.stringify(bank);
      const loaded: ResearchBank = JSON.parse(saved);

      expect(loaded.upgrades[0].currentLevel).toBe(5);
    });

    it('should maintain total spent', () => {
      bank.totalKillCreditsSpent = 100;

      const saved = JSON.stringify(bank);
      const loaded: ResearchBank = JSON.parse(saved);

      expect(loaded.totalKillCreditsSpent).toBe(100);
    });
  });

  describe('Integration scenarios', () => {
    it('should provide meaningful bonuses at max level', () => {
      bank.upgrades.forEach(u => u.currentLevel = u.maxLevel);

      const bonuses = getAllBonuses(bank);

      expect(bonuses.damage).toBeGreaterThanOrEqual(20); // At least 20%
      expect(bonuses.exp).toBeGreaterThanOrEqual(30);    // At least 30%
    });

    it('should scale costs appropriately', () => {
      const upgrade = bank.upgrades[0];

      const cost1 = getUpgradeCost(upgrade);
      upgrade.currentLevel = 1;
      const cost2 = getUpgradeCost(upgrade);
      upgrade.currentLevel = 2;
      const cost3 = getUpgradeCost(upgrade);

      expect(cost2).toBeGreaterThan(cost1);
      expect(cost3).toBeGreaterThan(cost2);
    });
  });
});

