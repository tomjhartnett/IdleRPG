import { bossZoneForMilestone } from '../engine/zones';
/**
 * Milestone Boss System
 *
 * Special boss encounters at levels 5, 10, 25, 50
 * - Harder than normal monsters
 * - Special rewards (Set Tokens, Relic Materials)
 * - First-clear bonuses
 * - Cannot be farmed repeatedly for rewards
 */

export interface MilestoneBoss {
  level: number;
  name: string;
  description: string;

  // Stats (multipliers of normal monster)
  healthMultiplier: number;
  damageMultiplier: number;

  // Rewards
  guaranteedRewards: BossReward[];
  firstClearBonus: BossReward[];

  // Status
  hasBeenDefeated: boolean;
  timesDefeated: number;
}

export interface BossReward {
  type: 'set_token' | 'relic_material' | 'gold' | 'item' | 'skill_point';
  amount: number;
  rarity?: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
}

/**
 * Check if player is at a milestone boss level (every 50 levels)
 */
export function isMilestoneBossLevel(level: number): boolean {
  return level > 0 && level % 25 === 0;
}

/**
 * Check if player is at a regular boss level (every 50 levels)
 */
export function isRegularBossLevel(level: number): boolean {
  return isMilestoneBossLevel(level);
}

/**
 * Check if player should encounter any type of boss (every 50 levels)
 */
export function isBossLevel(level: number): boolean {
  return isMilestoneBossLevel(level);
}

/**
 * Get milestone boss for a given level (dynamically creates for every 25 levels)
 */
export function getMilestoneBoss(level: number): MilestoneBoss | null {
  // Named after the zone it guards (D14): the zone containing level - 1.
  const name = bossZoneForMilestone(level).bossName;
  if (!isMilestoneBossLevel(level)) {
    return null;
  }

  // Check if we have a predefined boss for this level
  const predefinedBoss = MILESTONE_BOSSES.find(b => b.level === level);
  if (predefinedBoss) {
    return { ...predefinedBoss, name };
  }

  // Dynamically create boss for levels beyond predefined ones
  const tier = Math.floor(level / 25);
  return {
    level,
    name,
    description: `A powerful guardian protecting the realm at level ${level}.`,
    healthMultiplier: 3.0 + (tier * 0.5),
    damageMultiplier: 1.5 + (tier * 0.25),
    guaranteedRewards: [
      { type: 'gold', amount: level * 50 },
      { type: 'item', amount: 1 + Math.floor(tier / 2), rarity: tier >= 4 ? 'Legendary' : tier >= 2 ? 'Epic' : 'Rare' },
      { type: 'set_token', amount: Math.min(5, 1 + tier) }
    ],
    firstClearBonus: [
      { type: 'skill_point', amount: tier },
      { type: 'set_token', amount: Math.min(5, 1 + tier) }
    ],
    hasBeenDefeated: false,
    timesDefeated: 0
  };
}

/**
 * Check if boss can be fought (not already defeated or in cooldown)
 */
export function canFightBoss(boss: MilestoneBoss): boolean {
  // Bosses can always be fought, but only give rewards once
  return true;
}

/**
 * Get rewards for defeating boss
 */
export function getBossRewards(boss: MilestoneBoss, isFirstClear: boolean): BossReward[] {
  const rewards = [...boss.guaranteedRewards];

  if (isFirstClear) {
    rewards.push(...boss.firstClearBonus);
  }

  return rewards;
}

/**
 * Award boss rewards to player
 */
export function awardBossRewards(
  rewards: BossReward[],
  playerGold: number,
  playerSkillPoints: number
): { gold: number; skillPoints: number; setTokens: number; relicMaterials: number } {
  let gold = playerGold;
  let skillPoints = playerSkillPoints;
  let setTokens = 0;
  let relicMaterials = 0;

  for (const reward of rewards) {
    switch (reward.type) {
      case 'gold':
        gold += reward.amount;
        break;
      case 'skill_point':
        skillPoints += reward.amount;
        break;
      case 'set_token':
        setTokens += reward.amount;
        break;
      case 'relic_material':
        relicMaterials += reward.amount;
        break;
      // 'item' handled separately in combat service
    }
  }

  return { gold, skillPoints, setTokens, relicMaterials };
}

/**
 * Milestone boss levels
 */
export const MILESTONE_BOSS_LEVELS = [25, 50, 75, 100, 125, 150];

/**
 * Milestone boss database
 */
export const MILESTONE_BOSSES: MilestoneBoss[] = [
  {
    level: 5,
    name: 'Corrupted Guardian',
    description: 'A once-noble protector, now twisted by dark magic.',
    healthMultiplier: 3.0,
    damageMultiplier: 1.5,
    guaranteedRewards: [
      { type: 'gold', amount: 100 },
      { type: 'item', amount: 1, rarity: 'Rare' },
      { type: 'set_token', amount: 1 }
    ],
    firstClearBonus: [
      { type: 'skill_point', amount: 1 },
      { type: 'set_token', amount: 1 }
    ],
    hasBeenDefeated: false,
    timesDefeated: 0
  },
  {
    level: 10,
    name: 'Shadow Assassin',
    description: 'A deadly killer that strikes from the darkness.',
    healthMultiplier: 4.0,
    damageMultiplier: 2.0,
    guaranteedRewards: [
      { type: 'gold', amount: 250 },
      { type: 'item', amount: 1, rarity: 'Epic' },
      { type: 'set_token', amount: 2 }
    ],
    firstClearBonus: [
      { type: 'skill_point', amount: 2 },
      { type: 'relic_material', amount: 5 },
      { type: 'set_token', amount: 2 }
    ],
    hasBeenDefeated: false,
    timesDefeated: 0
  },
  {
    level: 25,
    name: 'Ancient Dragon',
    description: 'A legendary beast of immense power and age.',
    healthMultiplier: 5.0,
    damageMultiplier: 2.5,
    guaranteedRewards: [
      { type: 'gold', amount: 1000 },
      { type: 'item', amount: 2, rarity: 'Epic' },
      { type: 'relic_material', amount: 10 },
      { type: 'set_token', amount: 3 }
    ],
    firstClearBonus: [
      { type: 'skill_point', amount: 3 },
      { type: 'relic_material', amount: 25 },
      { type: 'set_token', amount: 3 }
    ],
    hasBeenDefeated: false,
    timesDefeated: 0
  },
  {
    level: 50,
    name: 'Void Sovereign',
    description: 'An entity from beyond reality, wielding unfathomable power.',
    healthMultiplier: 7.0,
    damageMultiplier: 3.0,
    guaranteedRewards: [
      { type: 'gold', amount: 5000 },
      { type: 'item', amount: 3, rarity: 'Legendary' },
      { type: 'relic_material', amount: 50 },
      { type: 'set_token', amount: 5 }
    ],
    firstClearBonus: [
      { type: 'skill_point', amount: 5 },
      { type: 'relic_material', amount: 100 },
      { type: 'item', amount: 1, rarity: 'Mythic' },
      { type: 'set_token', amount: 5 }
    ],
    hasBeenDefeated: false,
    timesDefeated: 0
  }
];

/**
 * Get boss scaling stats
 */
export function getBossStats(boss: MilestoneBoss, baseMonsterHealth: number, baseMonsterDamage: number): {
  health: number;
  damage: number;
} {
  return {
    health: Math.round(baseMonsterHealth * boss.healthMultiplier),
    damage: Math.round(baseMonsterDamage * boss.damageMultiplier)
  };
}

/**
 * Check if player should encounter boss (first time hitting this level)
 */
export function shouldEncounterBoss(
  playerLevel: number,
  defeatedBosses: number[]
): MilestoneBoss | null {
  if (!isMilestoneBossLevel(playerLevel)) {
    return null;
  }

  // Check if already defeated
  if (defeatedBosses.includes(playerLevel)) {
    return null;
  }

  return getMilestoneBoss(playerLevel);
}

/**
 * Mark boss as defeated
 */
export function defeatBoss(boss: MilestoneBoss): void {
  boss.hasBeenDefeated = true;
  boss.timesDefeated++;
}
