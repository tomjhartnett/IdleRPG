/**
 * Skill Framework v1
 *
 * Skills can be Active (manually triggered) or Passive (always active)
 * Skills scale with primary stat and weapon DPS
 * Active skills have resource costs and cooldowns
 */

export type SkillType = 'Active' | 'Passive';
export type ResourceType = 'Mana' | 'Energy' | 'Rage' | 'None';
export type SkillTag =
  | 'Damage'
  | 'Healing'
  | 'Buff'
  | 'Debuff'
  | 'AOE'
  | 'Single-Target'
  | 'Physical'
  | 'Magical'
  | 'Defensive';

export interface SkillScaling {
  primaryStatMultiplier: number;  // Multiplier for primary stat (STR/AGI/INT)
  weaponDPSMultiplier: number;    // Multiplier for weapon DPS
  basePower: number;              // Base power before scaling
}

export interface SkillEffect {
  type: 'damage' | 'heal' | 'buff' | 'debuff';
  value: number;                  // Calculated value after scaling
  duration?: number;              // For buffs/debuffs (in seconds)
  target?: 'self' | 'enemy';
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  type: SkillType;
  tags: SkillTag[];

  // Scaling
  scaling: SkillScaling;

  // Resource cost (for Active skills)
  resourceType: ResourceType;
  resourceCost: number;

  // Cooldown (for Active skills, in seconds)
  cooldown: number;
  currentCooldown: number;  // Tracks remaining cooldown

  // Icon/visual
  icon?: string;

  // Unlock requirements
  requiredLevel: number;
  requiredClass?: string;  // If skill is class-specific

  // Effect function - executed when skill is used
  execute?: (caster: any, target: any, scaling: SkillScaling) => SkillEffect;
}

/**
 * Player's skill loadout
 */
export interface SkillLoadout {
  slot1: Skill | null;
  slot2: Skill | null;
  slot3: Skill | null;
}

/**
 * Calculate skill power based on scaling
 */
export function calculateSkillPower(
  skill: Skill,
  primaryStat: number,
  weaponDPS: number
): number {
  const { basePower, primaryStatMultiplier, weaponDPSMultiplier } = skill.scaling;

  return basePower +
         (primaryStat * primaryStatMultiplier) +
         (weaponDPS * weaponDPSMultiplier);
}

/**
 * Check if skill is ready to use
 */
export function isSkillReady(skill: Skill, currentResources: number): boolean {
  // Check cooldown
  if (skill.currentCooldown > 0) {
    return false;
  }

  // Check resource cost
  if (skill.resourceCost > currentResources) {
    return false;
  }

  return true;
}

/**
 * Use a skill (triggers cooldown and consumes resources)
 */
export function useSkill(skill: Skill): void {
  skill.currentCooldown = skill.cooldown;
}

/**
 * Update skill cooldowns (called each game tick)
 */
export function updateCooldowns(skills: Skill[], deltaTime: number): void {
  skills.forEach(skill => {
    if (skill.currentCooldown > 0) {
      skill.currentCooldown = Math.max(0, skill.currentCooldown - deltaTime);
    }
  });
}

/**
 * Get all unlocked skills for a player
 */
export function getUnlockedSkills(
  allSkills: Skill[],
  playerLevel: number,
  playerClass?: string
): Skill[] {
  return allSkills.filter(skill => {
    // Check level requirement
    if (skill.requiredLevel > playerLevel) {
      return false;
    }

    // Check class requirement
    if (skill.requiredClass && skill.requiredClass !== playerClass) {
      return false;
    }

    return true;
  });
}

/**
 * Skill database - all available skills in the game
 */
export const ALL_SKILLS: Skill[] = [
  // === WARRIOR SKILLS ===
  {
    id: 'warrior_cleave',
    name: 'Cleave',
    description: 'Strike with massive force, dealing physical damage.',
    type: 'Active',
    tags: ['Damage', 'Physical', 'Single-Target'],
    scaling: {
      basePower: 20,
      primaryStatMultiplier: 1.5,
      weaponDPSMultiplier: 2.0
    },
    resourceType: 'Rage',
    resourceCost: 30,
    cooldown: 5,
    currentCooldown: 0,
    requiredLevel: 1,
    requiredClass: 'warrior'
  },
  {
    id: 'warrior_shield_bash',
    name: 'Shield Bash',
    description: 'Bash enemy with shield, dealing damage and reducing their attack.',
    type: 'Active',
    tags: ['Damage', 'Physical', 'Debuff', 'Single-Target'],
    scaling: {
      basePower: 15,
      primaryStatMultiplier: 1.0,
      weaponDPSMultiplier: 0.5
    },
    resourceType: 'Rage',
    resourceCost: 20,
    cooldown: 8,
    currentCooldown: 0,
    requiredLevel: 5,
    requiredClass: 'warrior'
  },
  {
    id: 'warrior_berserker',
    name: 'Berserker Stance',
    description: 'Increase damage dealt by 15%.',
    type: 'Passive',
    tags: ['Buff', 'Damage'],
    scaling: {
      basePower: 0,
      primaryStatMultiplier: 0,
      weaponDPSMultiplier: 0
    },
    resourceType: 'None',
    resourceCost: 0,
    cooldown: 0,
    currentCooldown: 0,
    requiredLevel: 10,
    requiredClass: 'warrior'
  },

  // === ROGUE SKILLS ===
  {
    id: 'rogue_backstab',
    name: 'Backstab',
    description: 'Strike from the shadows for massive damage.',
    type: 'Active',
    tags: ['Damage', 'Physical', 'Single-Target'],
    scaling: {
      basePower: 25,
      primaryStatMultiplier: 2.0,
      weaponDPSMultiplier: 1.5
    },
    resourceType: 'Energy',
    resourceCost: 40,
    cooldown: 6,
    currentCooldown: 0,
    requiredLevel: 1,
    requiredClass: 'rogue'
  },
  {
    id: 'rogue_evasion',
    name: 'Evasion',
    description: 'Increase dodge chance by 20%.',
    type: 'Passive',
    tags: ['Defensive', 'Buff'],
    scaling: {
      basePower: 0,
      primaryStatMultiplier: 0,
      weaponDPSMultiplier: 0
    },
    resourceType: 'None',
    resourceCost: 0,
    cooldown: 0,
    currentCooldown: 0,
    requiredLevel: 5,
    requiredClass: 'rogue'
  },
  {
    id: 'rogue_poison',
    name: 'Apply Poison',
    description: 'Poison enemy, dealing damage over time.',
    type: 'Active',
    tags: ['Damage', 'Physical', 'Debuff', 'Single-Target'],
    scaling: {
      basePower: 10,
      primaryStatMultiplier: 0.8,
      weaponDPSMultiplier: 1.0
    },
    resourceType: 'Energy',
    resourceCost: 25,
    cooldown: 10,
    currentCooldown: 0,
    requiredLevel: 10,
    requiredClass: 'rogue'
  },

  // === MAGE SKILLS ===
  {
    id: 'mage_fireball',
    name: 'Fireball',
    description: 'Hurl a blazing fireball at the enemy.',
    type: 'Active',
    tags: ['Damage', 'Magical', 'Single-Target'],
    scaling: {
      basePower: 30,
      primaryStatMultiplier: 2.5,
      weaponDPSMultiplier: 1.0
    },
    resourceType: 'Mana',
    resourceCost: 35,
    cooldown: 4,
    currentCooldown: 0,
    requiredLevel: 1,
    requiredClass: 'mage'
  },
  {
    id: 'mage_frost_armor',
    name: 'Frost Armor',
    description: 'Reduce damage taken by 10%.',
    type: 'Passive',
    tags: ['Defensive', 'Buff', 'Magical'],
    scaling: {
      basePower: 0,
      primaryStatMultiplier: 0,
      weaponDPSMultiplier: 0
    },
    resourceType: 'None',
    resourceCost: 0,
    cooldown: 0,
    currentCooldown: 0,
    requiredLevel: 5,
    requiredClass: 'mage'
  },
  {
    id: 'mage_arcane_blast',
    name: 'Arcane Blast',
    description: 'Release a burst of arcane energy.',
    type: 'Active',
    tags: ['Damage', 'Magical', 'AOE'],
    scaling: {
      basePower: 40,
      primaryStatMultiplier: 2.0,
      weaponDPSMultiplier: 0.8
    },
    resourceType: 'Mana',
    resourceCost: 50,
    cooldown: 12,
    currentCooldown: 0,
    requiredLevel: 10,
    requiredClass: 'mage'
  },

  // === UNIVERSAL SKILLS ===
  {
    id: 'universal_quick_strike',
    name: 'Quick Strike',
    description: 'Fast attack with no cooldown.',
    type: 'Active',
    tags: ['Damage', 'Physical', 'Single-Target'],
    scaling: {
      basePower: 10,
      primaryStatMultiplier: 0.5,
      weaponDPSMultiplier: 1.0
    },
    resourceType: 'None',
    resourceCost: 0,
    cooldown: 0,
    currentCooldown: 0,
    requiredLevel: 1
  },
  {
    id: 'universal_meditation',
    name: 'Meditation',
    description: 'Regenerate resources 50% faster.',
    type: 'Passive',
    tags: ['Buff'],
    scaling: {
      basePower: 0,
      primaryStatMultiplier: 0,
      weaponDPSMultiplier: 0
    },
    resourceType: 'None',
    resourceCost: 0,
    cooldown: 0,
    currentCooldown: 0,
    requiredLevel: 15
  }
];

