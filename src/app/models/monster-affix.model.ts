/**
 * Combat affixes: monster traits that threaten different builds.
 *
 * Distinct from MONSTER_AFFIX_BONUSES in entity.model.ts, which are naming suffixes that
 * feed the Bestiary's permanent player bonuses. Those do not change how a fight plays.
 * These do.
 *
 * The design goal is asymmetric danger. A monster should not be hard merely because it
 * has more HP and damage - it should be hard for *your* build specifically. A fast
 * low-damage weapon struggles against Armored and Thorned; a slow heavy weapon struggles
 * against Nimble; a crit build struggles against Resistant. That is what gives EHP,
 * attack speed and build composition value without making ordinary combat lethal.
 *
 * Every effect is expressed as a pure function of the fight context so the live combat
 * loop and the headless simulation consume the same rules.
 */

export type AffixId =
  | 'armored'
  | 'nimble'
  | 'brutal'
  | 'frenzied'
  | 'vampiric'
  | 'thorned'
  | 'executioner'
  | 'nullifying'
  | 'resistant'
  | 'regenerating';

export interface MonsterAffix {
  id: AffixId;
  /** Shown in the monster name, e.g. "Ironhide". */
  name: string;
  /** One-line player-facing explanation of the threat. */
  description: string;
  /** Which build this punishes, for tooltips. */
  counters: string;
  /** Contribution to the encounter's danger score. Higher = more dangerous. */
  dangerWeight: number;
  /** Multiplier contribution to loot quality. */
  lootBonus: number;
}

export const MONSTER_AFFIXES: Record<AffixId, MonsterAffix> = {
  armored: {
    id: 'armored',
    name: 'Ironhide',
    description: 'Heavily armored. Shrugs off small hits.',
    counters: 'Fast, low-damage weapons',
    dangerWeight: 1.0,
    lootBonus: 0.15
  },
  nimble: {
    id: 'nimble',
    name: 'Nimble',
    description: 'Evasive. Frequently dodges attacks.',
    counters: 'Slow, heavy weapons',
    dangerWeight: 1.0,
    lootBonus: 0.15
  },
  brutal: {
    id: 'brutal',
    name: 'Brutal',
    description: 'Slow but devastating hits.',
    counters: 'Low EHP builds',
    dangerWeight: 1.2,
    lootBonus: 0.20
  },
  frenzied: {
    id: 'frenzied',
    name: 'Frenzied',
    description: 'Attacks faster as the fight drags on.',
    counters: 'Long fights',
    dangerWeight: 1.3,
    lootBonus: 0.25
  },
  vampiric: {
    id: 'vampiric',
    name: 'Vampiric',
    description: 'Heals for part of the damage it deals.',
    counters: 'Low damage output',
    dangerWeight: 1.2,
    lootBonus: 0.20
  },
  thorned: {
    id: 'thorned',
    name: 'Thorned',
    description: 'Retaliates against every incoming hit.',
    counters: 'Fast attack speed',
    dangerWeight: 1.1,
    lootBonus: 0.20
  },
  executioner: {
    id: 'executioner',
    name: 'Executioner',
    description: 'Deals more damage the more wounded you are.',
    counters: 'Attrition fights',
    dangerWeight: 1.4,
    lootBonus: 0.30
  },
  nullifying: {
    id: 'nullifying',
    name: 'Nullifying',
    description: 'Weakens your relic bonuses.',
    counters: 'Relic-dependent builds',
    dangerWeight: 1.2,
    lootBonus: 0.25
  },
  resistant: {
    id: 'resistant',
    name: 'Resistant',
    description: 'Takes reduced damage from critical hits.',
    counters: 'Crit-focused builds',
    dangerWeight: 1.1,
    lootBonus: 0.20
  },
  regenerating: {
    id: 'regenerating',
    name: 'Regenerating',
    description: 'Continuously heals. Needs sustained damage to kill.',
    counters: 'Burst-only damage',
    dangerWeight: 1.3,
    lootBonus: 0.25
  }
};

export const ALL_AFFIX_IDS = Object.keys(MONSTER_AFFIXES) as AffixId[];

/** Snapshot of the fight used to resolve affix effects. */
export interface AffixContext {
  /** Fraction of the player's max HP remaining, 0-1. */
  playerHpFraction: number;
  /** Seconds elapsed in the current fight. */
  elapsedSeconds: number;
  /** Whether the incoming player hit was a critical. */
  wasCrit?: boolean;
  /** The attacking weapon's swing interval in seconds. */
  playerAttackSpeed?: number;
}

const has = (affixes: AffixId[], id: AffixId) => affixes.includes(id);

/** Extra damage reduction the monster gets, added to its armour-derived DR. */
export function affixDamageReduction(affixes: AffixId[]): number {
  return has(affixes, 'armored') ? 0.35 : 0;
}

/** Extra dodge chance (percentage points) the monster gets. */
export function affixDodgeChance(affixes: AffixId[]): number {
  return has(affixes, 'nimble') ? 30 : 0;
}

/** Multiplier on damage the monster deals. */
export function affixOutgoingDamageMultiplier(affixes: AffixId[], ctx: AffixContext): number {
  let multiplier = 1;

  if (has(affixes, 'brutal')) {
    multiplier *= 2.2;
  }

  if (has(affixes, 'executioner')) {
    // Up to +100% as the player approaches death.
    multiplier *= 1 + (1 - Math.max(0, Math.min(1, ctx.playerHpFraction)));
  }

  return multiplier;
}

/**
 * Multiplier on the monster's swing interval. Below 1 means it attacks faster.
 */
export function affixAttackSpeedMultiplier(affixes: AffixId[], ctx: AffixContext): number {
  let multiplier = 1;

  if (has(affixes, 'brutal')) {
    multiplier *= 1.8; // slow, telegraphed hits
  }

  if (has(affixes, 'frenzied')) {
    // Ramps to roughly twice speed over 30 seconds, then holds.
    const ramp = Math.min(1, ctx.elapsedSeconds / 30);
    multiplier *= 1 / (1 + ramp);
  }

  return multiplier;
}

/** Multiplier applied to damage the player deals, from crit resistance. */
export function affixIncomingDamageMultiplier(affixes: AffixId[], ctx: AffixContext): number {
  if (has(affixes, 'resistant') && ctx.wasCrit) {
    return 0.5;
  }
  return 1;
}

/** HP the monster regains for damage it dealt. */
export function affixLifesteal(affixes: AffixId[], damageDealt: number): number {
  return has(affixes, 'vampiric') ? damageDealt * 0.4 : 0;
}

/**
 * Damage reflected back at the player for being hit.
 *
 * Scaled by the attacker's swing speed so it punishes fast weapons specifically:
 * a 0.5s weapon takes far more total retaliation than a 2s weapon over a fight.
 */
export function affixRetaliation(
  affixes: AffixId[],
  monsterMaxHp: number,
  ctx: AffixContext
): number {
  if (!has(affixes, 'thorned')) return 0;

  const speed = ctx.playerAttackSpeed ?? 1;
  const speedFactor = Math.max(0.5, Math.min(3, 1 / Math.max(0.1, speed)));
  return monsterMaxHp * 0.01 * speedFactor;
}

/** HP per second the monster regenerates. */
export function affixRegenPerSecond(affixes: AffixId[], monsterMaxHp: number): number {
  return has(affixes, 'regenerating') ? monsterMaxHp * 0.03 : 0;
}

/** Multiplier applied to the player's relic bonuses during this fight. */
export function affixRelicEffectMultiplier(affixes: AffixId[]): number {
  return has(affixes, 'nullifying') ? 0.4 : 1;
}

/** Combined danger weight of a set of affixes. 0 when there are none. */
export function affixDangerWeight(affixes: AffixId[]): number {
  return affixes.reduce((sum, id) => sum + (MONSTER_AFFIXES[id]?.dangerWeight ?? 0), 0);
}

/** Combined loot multiplier contribution. */
export function affixLootBonus(affixes: AffixId[]): number {
  return affixes.reduce((sum, id) => sum + (MONSTER_AFFIXES[id]?.lootBonus ?? 0), 0);
}

/** Human-readable trait list for the monster panel. */
export function describeAffixes(affixes: AffixId[]): string[] {
  return affixes.map(id => MONSTER_AFFIXES[id]?.description).filter(Boolean) as string[];
}

/** Affix name prefix for the monster's display name, e.g. "Ironhide Frenzied". */
export function affixNamePrefix(affixes: AffixId[]): string {
  return affixes.map(id => MONSTER_AFFIXES[id]?.name).filter(Boolean).join(' ');
}
