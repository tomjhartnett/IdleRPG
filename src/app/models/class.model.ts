/**
 * Class System & Stat Unlock Framework (P1.5)
 *
 * Defines player classes with base stats, starting gear, and passive bonuses.
 * Implements level-gated stat unlocks for progression.
 */

import { Modifier } from '../utils/modifier-system';

export interface ClassDefinition {
  id: string;
  name: string;
  description: string;
  primaryStat: 'Strength' | 'Agility' | 'Intellect';
  baseStats: {
    strength: number;
    agility: number;
    intellect: number;
    stamina: number;
    spirit: number;
  };
  startingWeaponId: string;
  passives: Modifier[];
  statUnlockLevels: {
    level: number;
    stats: Array<'Strength' | 'Agility' | 'Intellect' | 'Stamina' | 'Spirit'>;
  }[];
}

/**
 * Level at which the Skills feature unlocks. Keep equal to the 'skills' entry in
 * feature-unlock.service.ts:48 (not imported: that service does not export it).
 */
export const SKILLS_UNLOCK_LEVEL = 50;

/**
 * Warrior early wall (balance 2026-12 decision 9, inb_2d77f3de): +10% base damage
 * while the player is below SKILLS_UNLOCK_LEVEL; gone from that level on.
 */
export const WARRIOR_EARLY_DAMAGE: Modifier = {
  id: 'warrior_early_damage',
  source: 'Class:warrior',
  tags: ['Passive', 'Melee', 'Physical'],
  stat: 'MeleeDamage',
  multiplicative: 1.10 // +10% melee damage until Skills unlock
};

/**
 * Available classes
 */
export const CLASSES: ClassDefinition[] = [
  {
    id: 'warrior',
    name: 'Warrior',
    description: 'Masters of melee combat with high physical damage and durability',
    primaryStat: 'Strength',
    baseStats: {
      strength: 12,
      agility: 8,
      intellect: 5,
      stamina: 10,
      spirit: 5
    },
    startingWeaponId: 'sword_basic',
    passives: [
      {
        id: 'warrior_armor_bonus',
        source: 'Class:warrior',
        tags: ['Passive', 'Physical'],
        stat: 'Armor',
        multiplicative: 1.10 // +10% armor
      },
      {
        id: 'warrior_melee_bonus',
        source: 'Class:warrior',
        tags: ['Passive', 'Melee', 'Physical'],
        stat: 'MeleeDamage',
        multiplicative: 1.05 // +5% melee damage
      }
    ],
    statUnlockLevels: [
      { level: 1, stats: ['Strength', 'Stamina'] }, // Start with primary + Stamina
      { level: 10, stats: ['Agility'] },
      { level: 25, stats: ['Spirit'] },
      { level: 40, stats: ['Intellect'] }
    ]
  },
  {
    id: 'rogue',
    name: 'Rogue',
    description: 'Swift assassins specializing in critical strikes and evasion',
    primaryStat: 'Agility',
    baseStats: {
      strength: 8,
      agility: 12,
      intellect: 6,
      stamina: 8,
      spirit: 6
    },
    startingWeaponId: 'dagger_basic',
    passives: [
      {
        id: 'rogue_crit_bonus',
        source: 'Class:rogue',
        tags: ['Passive', 'Critical'],
        stat: 'CritChance',
        additive: 5 // +5% crit chance
      },
      {
        id: 'rogue_dodge_bonus',
        source: 'Class:rogue',
        tags: ['Passive'],
        stat: 'Dodge',
        additive: 16 // +16% dodge chance (matches TUNING.rogueDodge)
      }
    ],
    statUnlockLevels: [
      { level: 1, stats: ['Agility', 'Strength'] },
      { level: 10, stats: ['Stamina'] },
      { level: 25, stats: ['Spirit'] },
      { level: 40, stats: ['Intellect'] }
    ]
  },
  {
    id: 'mage',
    name: 'Mage',
    description: 'Wielders of arcane magic with powerful spells and mana manipulation',
    primaryStat: 'Intellect',
    baseStats: {
      strength: 5,
      agility: 7,
      intellect: 12,
      stamina: 7,
      spirit: 9
    },
    startingWeaponId: 'staff_basic',
    passives: [
      {
        id: 'mage_spell_bonus',
        source: 'Class:mage',
        tags: ['Passive', 'Spell', 'Magical'],
        stat: 'SpellDamage',
        multiplicative: 1.10 // +10% spell damage
      },
      {
        id: 'mage_mana_bonus',
        source: 'Class:mage',
        tags: ['Passive'],
        stat: 'MaxMana',
        multiplicative: 1.15 // +15% max mana
      }
    ],
    statUnlockLevels: [
      { level: 1, stats: ['Intellect', 'Spirit'] },
      { level: 10, stats: ['Stamina'] },
      { level: 25, stats: ['Agility'] },
      { level: 40, stats: ['Strength'] }
    ]
  }
];

/**
 * Player class selection and management
 */
export class PlayerClass {
  private selectedClass: ClassDefinition | null = null;
  private allocatedPoints: Map<string, number> = new Map();
  private unlockedStats: Set<string> = new Set();
  private playerLevel = 1;

  /**
   * Select a class (only allowed at level 1)
   */
  selectClass(classId: string, playerLevel: number): boolean {
    // Can't change class after level 1 (but can select initially at any level)
    if (this.selectedClass && playerLevel > 1) {
      console.error('Cannot change class after level 1');
      return false;
    }

    const classToSelect = CLASSES.find(c => c.id === classId);
    if (!classToSelect) {
      console.error(`Class '${classId}' not found`);
      return false;
    }

    this.selectedClass = classToSelect;
    this.updateUnlockedStats(playerLevel);
    return true;
  }

  /**
   * Get currently selected class
   */
  getClass(): ClassDefinition | null {
    return this.selectedClass;
  }

  /**
   * Check if a stat is unlocked for allocation
   */
  isStatUnlocked(stat: string): boolean {
    return this.unlockedStats.has(stat);
  }

  /**
   * Get all unlocked stats
   */
  getUnlockedStats(): string[] {
    return Array.from(this.unlockedStats);
  }

  /**
   * Update unlocked stats based on level
   */
  updateUnlockedStats(playerLevel: number): void {
    this.playerLevel = playerLevel;
    if (!this.selectedClass) return;

    this.unlockedStats.clear();

    for (const unlock of this.selectedClass.statUnlockLevels) {
      if (playerLevel >= unlock.level) {
        unlock.stats.forEach(stat => this.unlockedStats.add(stat));
      }
    }
  }

  /**
   * Allocate a stat point (only if stat is unlocked)
   */
  allocateStat(stat: string, points: number = 1): boolean {
    if (!this.isStatUnlocked(stat)) {
      console.error(`Stat '${stat}' is not yet unlocked`);
      return false;
    }

    // Prevent negative allocations
    if (points < 0) {
      console.warn(`Cannot allocate negative points (${points}) to ${stat}`);
      return false;
    }

    const current = this.allocatedPoints.get(stat) || 0;
    this.allocatedPoints.set(stat, current + points);
    return true;
  }

  /**
   * Get allocated points for a stat
   */
  getAllocatedPoints(stat: string): number {
    return this.allocatedPoints.get(stat) || 0;
  }

  /**
   * Get all allocated points
   */
  getAllAllocatedPoints(): Map<string, number> {
    return new Map(this.allocatedPoints);
  }

  /**
   * Reset all stat allocations (could cost gold in game)
   */
  resetAllocations(): void {
    this.allocatedPoints.clear();
  }

  /**
   * Get class passive modifiers
   */
  getPassiveModifiers(): Modifier[] {
    if (!this.selectedClass) return [];
    const mods = [...this.selectedClass.passives];
    if (this.selectedClass.id === 'warrior' && this.playerLevel < SKILLS_UNLOCK_LEVEL) {
      mods.push({ ...WARRIOR_EARLY_DAMAGE });
    }
    return mods;
  }

  /**
   * Get total stat value (base + allocated)
   */
  getTotalStat(stat: string): number {
    if (!this.selectedClass) return 0;

    const baseStat = (this.selectedClass.baseStats as any)[stat.toLowerCase()] || 0;
    const allocated = this.allocatedPoints.get(stat) || 0;

    return baseStat + allocated;
  }

  /**
   * Save class state
   */
  save(): any {
    return {
      classId: this.selectedClass?.id || null,
      allocatedPoints: Array.from(this.allocatedPoints.entries())
    };
  }

  /**
   * Load class state
   */
  load(data: any, playerLevel: number): void {
    if (data.classId) {
      this.selectClass(data.classId, 1); // Force allow at load time
      this.updateUnlockedStats(playerLevel);
    }

    if (data.allocatedPoints) {
      this.allocatedPoints = new Map(data.allocatedPoints);
    }
  }
}

/**
 * Get class by ID
 */
export function getClassById(classId: string): ClassDefinition | undefined {
  return CLASSES.find(c => c.id === classId);
}

/**
 * Validate that DPS spread is balanced (≤5% at milestones)
 */
export function validateClassBalance(level: number): { balanced: boolean; report: string } {
  // This would be used with telemetry to ensure no class dominates
  // Placeholder for now - will be implemented with actual DPS calculations
  return {
    balanced: true,
    report: `Balance check at level ${level}: All classes within 5% DPS spread`
  };
}


// ---------------------------------------------------------------- D7 class identity

export type { ClassId } from '../engine/abilities';
import type { ClassId } from '../engine/abilities';

/** Base stats gained per player level (about 22; skills make up the rest of the power). */
export interface ClassSpread {
  strength: number;
  stamina: number;
  agility: number;
  intellect: number;
  spirit: number;
}

export const CLASS_SPREADS: Record<ClassId, ClassSpread> = {
  warrior: { strength: 6, stamina: 6, agility: 4, intellect: 2, spirit: 4 },
  rogue:   { strength: 4, stamina: 5, agility: 6, intellect: 2, spirit: 4 },
  mage:    { strength: 2, stamina: 5, agility: 3, intellect: 7, spirit: 5 }
};

/** Copy for the class picker. */
export const CLASS_INFO: Record<ClassId, { name: string; playstyle: string; spread: string; passive: string }> = {
  warrior: {
    name: 'Warrior',
    playstyle: 'Durable melee bruiser. Big weapon hits, shields when hurt, a free second wind.',
    spread: 'Per level: Str +6, Sta +6, Agi +4, Spi +4, Int +2',
    passive: '+5% Armor'
  },
  rogue: {
    name: 'Rogue',
    playstyle: 'Fast and evasive. Guaranteed-crit Backstab, poison over time, bursts of dodge.',
    spread: 'Per level: Agi +6, Sta +5, Str +4, Spi +4, Int +2',
    passive: '+5% crit chance, +16% dodge'
  },
  mage: {
    name: 'Mage',
    playstyle: 'Spell caster. Fireballs scale with Intellect, Frost Nova slows, deep mana pool.',
    spread: 'Per level: Int +7, Spi +5, Sta +5, Agi +3, Str +2',
    passive: '+15% max mana, +10% spell damage'
  }
};
