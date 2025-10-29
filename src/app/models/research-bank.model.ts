/**
 * Bestiary Research Bank
 *
 * Allows players to spend excess bestiary kill credits for small global buffs
 * - Rate-limited to prevent abuse
 * - Maintains "no below-best farm" rule
 * - Persistent upgrades that survive rebirth
 */

export interface ResearchUpgrade {
  id: string;
  name: string;
  description: string;
  type: 'damage' | 'defense' | 'gold' | 'exp' | 'special';
  maxLevel: number;
  costPerLevel: number;      // Base kill credit cost
  bonusPerLevel: number;     // Bonus granted per level (percentage)
  currentLevel: number;
}

export interface ResearchBank {
  upgrades: ResearchUpgrade[];
  totalKillCreditsSpent: number;
  lastSpendTime: number;      // Timestamp of last spend
  dailySpendLimit: number;    // Max credits spendable per day
  spentToday: number;         // Credits spent in current day
}

/**
 * Daily spending limit (prevents abuse)
 */
export const DAILY_SPEND_LIMIT = 100;

/**
 * Time between spends (rate limiting)
 */
export const SPEND_COOLDOWN_MS = 5000; // 5 seconds

/**
 * Available research upgrades
 */
export const RESEARCH_UPGRADES: ResearchUpgrade[] = [
  {
    id: 'damage_research',
    name: 'Combat Mastery',
    description: 'Increases all damage dealt',
    type: 'damage',
    maxLevel: 10,
    costPerLevel: 5,
    bonusPerLevel: 2,      // +2% per level
    currentLevel: 0
  },
  {
    id: 'defense_research',
    name: 'Defensive Training',
    description: 'Increases armor and reduces damage taken',
    type: 'defense',
    maxLevel: 10,
    costPerLevel: 5,
    bonusPerLevel: 2,      // +2% per level
    currentLevel: 0
  },
  {
    id: 'gold_research',
    name: 'Treasure Hunter',
    description: 'Increases gold gained from kills',
    type: 'gold',
    maxLevel: 10,
    costPerLevel: 5,
    bonusPerLevel: 3,      // +3% per level
    currentLevel: 0
  },
  {
    id: 'exp_research',
    name: 'Quick Learner',
    description: 'Increases experience gained from kills',
    type: 'exp',
    maxLevel: 10,
    costPerLevel: 5,
    bonusPerLevel: 3,      // +3% per level
    currentLevel: 0
  },
  {
    id: 'crit_research',
    name: 'Critical Analysis',
    description: 'Increases critical strike chance',
    type: 'special',
    maxLevel: 5,
    costPerLevel: 10,
    bonusPerLevel: 1,      // +1% crit chance per level
    currentLevel: 0
  }
];

/**
 * Initialize research bank
 */
export function createResearchBank(): ResearchBank {
  return {
    upgrades: RESEARCH_UPGRADES.map(u => ({ ...u })),
    totalKillCreditsSpent: 0,
    lastSpendTime: 0,
    dailySpendLimit: DAILY_SPEND_LIMIT,
    spentToday: 0
  };
}

/**
 * Check if a new day has started (reset daily limit)
 */
export function isNewDay(lastSpendTime: number): boolean {
  if (lastSpendTime === 0) return false;

  const last = new Date(lastSpendTime);
  const now = new Date();

  return last.getDate() !== now.getDate() ||
         last.getMonth() !== now.getMonth() ||
         last.getFullYear() !== now.getFullYear();
}

/**
 * Reset daily spending if new day
 */
export function updateDailyLimit(bank: ResearchBank): void {
  if (isNewDay(bank.lastSpendTime)) {
    bank.spentToday = 0;
  }
}

/**
 * Check if player can spend kill credits
 */
export function canSpendCredits(
  bank: ResearchBank,
  amount: number,
  availableCredits: number
): { canSpend: boolean; reason?: string } {
  // Update daily limit if new day
  updateDailyLimit(bank);

  // Check cooldown
  const timeSinceLastSpend = Date.now() - bank.lastSpendTime;
  if (timeSinceLastSpend < SPEND_COOLDOWN_MS && bank.lastSpendTime > 0) {
    const remaining = Math.ceil((SPEND_COOLDOWN_MS - timeSinceLastSpend) / 1000);
    return {
      canSpend: false,
      reason: `Cooldown active. Wait ${remaining}s`
    };
  }

  // Check if player has enough credits
  if (availableCredits < amount) {
    return {
      canSpend: false,
      reason: `Not enough credits. Have ${availableCredits}, need ${amount}`
    };
  }

  // Check daily limit
  if (bank.spentToday + amount > bank.dailySpendLimit) {
    const remaining = bank.dailySpendLimit - bank.spentToday;
    return {
      canSpend: false,
      reason: `Daily limit reached. ${remaining} credits remaining today`
    };
  }

  return { canSpend: true };
}

/**
 * Calculate cost for next level of upgrade
 */
export function getUpgradeCost(upgrade: ResearchUpgrade): number {
  if (upgrade.currentLevel >= upgrade.maxLevel) {
    return 0; // Already maxed
  }

  // Cost scales with level: baseCost * (level + 1)
  return upgrade.costPerLevel * (upgrade.currentLevel + 1);
}

/**
 * Purchase upgrade level
 */
export function purchaseUpgrade(
  bank: ResearchBank,
  upgradeId: string,
  availableCredits: number
): { success: boolean; creditsSpent: number; error?: string } {
  const upgrade = bank.upgrades.find(u => u.id === upgradeId);

  if (!upgrade) {
    return { success: false, creditsSpent: 0, error: 'Upgrade not found' };
  }

  if (upgrade.currentLevel >= upgrade.maxLevel) {
    return { success: false, creditsSpent: 0, error: 'Upgrade already maxed' };
  }

  const cost = getUpgradeCost(upgrade);
  const canSpend = canSpendCredits(bank, cost, availableCredits);

  if (!canSpend.canSpend) {
    return { success: false, creditsSpent: 0, error: canSpend.reason };
  }

  // Purchase upgrade
  upgrade.currentLevel++;
  bank.totalKillCreditsSpent += cost;
  bank.spentToday += cost;
  bank.lastSpendTime = Date.now();

  return { success: true, creditsSpent: cost };
}

/**
 * Get total bonus from all upgrades of a type
 */
export function getTotalBonus(
  bank: ResearchBank,
  type: 'damage' | 'defense' | 'gold' | 'exp' | 'special'
): number {
  return bank.upgrades
    .filter(u => u.type === type)
    .reduce((sum, u) => sum + (u.currentLevel * u.bonusPerLevel), 0);
}

/**
 * Get all active bonuses
 */
export function getAllBonuses(bank: ResearchBank): {
  damage: number;
  defense: number;
  gold: number;
  exp: number;
  critChance: number;
} {
  return {
    damage: getTotalBonus(bank, 'damage'),
    defense: getTotalBonus(bank, 'defense'),
    gold: getTotalBonus(bank, 'gold'),
    exp: getTotalBonus(bank, 'exp'),
    critChance: getTotalBonus(bank, 'special')
  };
}

/**
 * Calculate excess kill credits (above highest kill)
 * This follows the "no below-best farm" rule
 */
export function calculateExcessCredits(
  bestiary: Map<string, { kills: number; highestLevel: number }>,
  highestKillLevel: number
): number {
  let excess = 0;

  bestiary.forEach((data, affix) => {
    // Only count kills at or above the highest level killed
    if (data.highestLevel >= highestKillLevel) {
      excess += data.kills;
    }
  });

  return excess;
}

/**
 * Validate research bank state
 */
export function validateResearchBank(bank: ResearchBank): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Check upgrade levels
  for (const upgrade of bank.upgrades) {
    if (upgrade.currentLevel < 0) {
      errors.push(`${upgrade.name} has negative level`);
    }

    if (upgrade.currentLevel > upgrade.maxLevel) {
      errors.push(`${upgrade.name} exceeds max level`);
    }
  }

  // Check spending limits
  if (bank.spentToday > bank.dailySpendLimit) {
    errors.push('Daily spending exceeds limit');
  }

  if (bank.totalKillCreditsSpent < 0) {
    errors.push('Total credits spent is negative');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Get upgrade progress summary
 */
export function getUpgradeSummary(bank: ResearchBank): {
  totalLevels: number;
  maxLevels: number;
  completionPercent: number;
  activeUpgrades: number;
  maxedUpgrades: number;
} {
  let totalLevels = 0;
  let maxLevels = 0;
  let activeUpgrades = 0;
  let maxedUpgrades = 0;

  for (const upgrade of bank.upgrades) {
    totalLevels += upgrade.currentLevel;
    maxLevels += upgrade.maxLevel;

    if (upgrade.currentLevel > 0) activeUpgrades++;
    if (upgrade.currentLevel >= upgrade.maxLevel) maxedUpgrades++;
  }

  const completionPercent = maxLevels > 0 ? (totalLevels / maxLevels) * 100 : 0;

  return {
    totalLevels,
    maxLevels,
    completionPercent,
    activeUpgrades,
    maxedUpgrades
  };
}

