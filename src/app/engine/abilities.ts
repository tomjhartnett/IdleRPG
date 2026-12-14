/**
 * Class abilities (PLAN.md D7) as data, plus the pure builders that turn a player's
 * class, level and skill ranks into FightEngine AbilitySpecs and passive bonuses.
 *
 * No Angular and no Player import: callers pass an AbilityContext, so the engine,
 * the live game and the simulation share one copy of the numbers.
 */

import { AbilityEffect, AbilitySpec } from './fight-engine';

export type ClassId = 'warrior' | 'rogue' | 'mage';
export const CLASS_IDS: ClassId[] = ['warrior', 'rogue', 'mage'];
export type AbilityRole = 'damage' | 'heal' | 'defense' | 'buff' | 'mana' | 'passive';

export interface AbilityDef {
  id: string;
  name: string;
  classId: ClassId | 'any';
  kind: 'active' | 'passive';
  role: AbilityRole;
  /** Mana cost as a share of the standard pool (30 x level). 0 for passives. */
  manaCostPct: number;
  /** Cooldown in game seconds (0 for stat passives). */
  cooldown: number;
  unlockLevel: number;
  maxLevel: number;
  description: string;
  /** What each extra rank adds, for the tooltip. */
  perLevel: string;
  icon: string;
}

export const MAX_SKILL_LEVEL = 10;

function def(id: string, name: string, classId: AbilityDef['classId'], kind: AbilityDef['kind'], role: AbilityRole,
             manaCostPct: number, cooldown: number, unlockLevel: number, description: string, perLevel: string): AbilityDef {
  return { id, name, classId, kind, role, manaCostPct, cooldown, unlockLevel, maxLevel: MAX_SKILL_LEVEL,
    description, perLevel, icon: `assets/gen/abilities/abl_${id}.webp` };
}

/**
 * Tuning knobs. `base + perRank * (rank - 1)`. Damage values are multiples of the
 * player's average hit (physical or spell), heals and shields are shares of max HP.
 */
export const TUNING = {
  heroic_strike: { dmg: [1.0, 0.08] },
  iron_defense: { shield: [0.08, 0.01], duration: 8 },
  masterful_strikes: { strPct: [0.02, 0.02] },
  battle_shout: { haste: [0.1, 0.01], duration: 8 },
  second_wind: { heal: [0.12, 0.015], threshold: 0.3 },
  backstab: { dmg: [0.75, 0.06] },
  poison_blade: { dmg: [1.1, 0.1], ticks: 6, interval: 1 },
  evasive_maneuvers: { dodge: [0.2, 0.01], duration: 5 },
  keen_eye: { crit: [1, 0.5], critDmg: [0.15, 0.03] },
  shadowstep: { dmg: [1.0, 0.08], haste: 0.15, duration: 5 },
  fireball: { dmg: [2.2, 0.12] },
  /** fu-57: dmg 0.4/0.04 -> 1.2/0.08, slow 0.2 -> 0.5 (30 seeds fights-to-60 median mage 665 -> 431, warrior 293). */
  frost_nova: { dmg: [1.2, 0.08], slow: [0.5, 0.015], duration: 5 },
  mana_surge: { mana: [0.25, 0.025] },
  arcane_intellect: { intPct: [0.02, 0.02], manaPct: [0.05, 0.02] },
  ice_barrier: { shield: [0.1, 0.01], duration: 8 },
  healing_touch: { heal: [0.1, 0.01] },
  smite: { dmg: [0.8, 0.06] },
  /**
   * Class flat passives (class.model passives). rogueDodge 16 and keen_eye critDmg 0.15 (fu-27, Q-11 a):
   * at 4 / 0.03 the rogue lost most early boss attempts (30 seeds: 8 walls at 25, 7 runs over 1000
   * fights to 60); now its fights-to-60 spread matches the warrior's (median 271 vs 293, q75 387 vs 384).
   */
  rogueCrit: 5, rogueDodge: 16, warriorArmorPct: 0.05, mageManaPct: 0.25, mageSpellPct: 0.1,
  /** fu-292 (owner pick inb_2d77f3de): Warrior early wall, +10% physical damage while below the Skills unlock level. */
  warriorEarlyPhysicalPct: 0.10,
  /** Multiplies every manaCostPct (so a full pool affords about four casts). */
  costScale: 2.5,
  /** Mana regen per game second: spirit x this + level x regenPerLevel. */
  regenPerSpirit: 0.05, regenPerLevel: 0.25,
  /** The AI heals or defends below this HP share. */
  lowHp: 0.4
};

const at = (pair: number[], rank: number) => pair[0] + pair[1] * Math.max(0, rank - 1);

export const ABILITIES: AbilityDef[] = [
  def('heroic_strike', 'Heroic Strike', 'warrior', 'active', 'damage', 0.08, 6, 1,
    'A mighty blow that deals heavy weapon damage.', '+18% weapon damage per rank'),
  def('iron_defense', 'Iron Defense', 'warrior', 'active', 'defense', 0.12, 20, 5,
    'Raise an iron wall: absorbs damage equal to a share of your max HP for 8s.', '+2% max HP absorbed per rank'),
  def('masterful_strikes', 'Masterful Strikes', 'warrior', 'passive', 'passive', 0, 0, 10,
    'Passive. Increases Strength, and with it all weapon damage.', '+3% Strength per rank'),
  def('battle_shout', 'Battle Shout', 'warrior', 'active', 'buff', 0.1, 25, 20,
    'A war cry that speeds up your attacks for 10s.', '+2% attack speed per rank'),
  def('second_wind', 'Second Wind', 'warrior', 'passive', 'heal', 0, 9999, 30,
    'Passive. Once per fight, when HP falls below 35%, recover a share of max HP.', '+3% max HP healed per rank'),

  def('backstab', 'Backstab', 'rogue', 'active', 'damage', 0.08, 7, 1,
    'Strike a vital spot. Always a critical hit.', '+10% weapon damage per rank'),
  def('poison_blade', 'Poison Blade', 'rogue', 'active', 'damage', 0.08, 10, 5,
    'Coat your blade in venom: damage over 6 seconds.', '+20% weapon damage over the duration per rank'),
  def('evasive_maneuvers', 'Evasive Maneuvers', 'rogue', 'active', 'defense', 0.1, 20, 10,
    'Dodge a large share of attacks for 6s.', '+2% dodge per rank'),
  def('keen_eye', 'Keen Eye', 'rogue', 'passive', 'passive', 0, 0, 20,
    'Passive. Increases critical strike chance and critical damage.', '+0.5% crit chance and +3% crit damage per rank'),
  def('shadowstep', 'Shadowstep', 'rogue', 'active', 'damage', 0.12, 18, 30,
    'Step through the shadows and strike, then attack 20% faster for 5s.', '+18% weapon damage per rank'),

  def('fireball', 'Fireball', 'mage', 'active', 'damage', 0.08, 5, 1,
    'Hurl a ball of fire that scales with Intellect.', '+20% spell damage per rank'),
  def('frost_nova', 'Frost Nova', 'mage', 'active', 'damage', 0.1, 18, 5,
    'Blast of frost: damages and slows the enemy\'s attacks for 6s.', '+1.5% slow and +8% spell damage per rank'),
  def('mana_surge', 'Mana Surge', 'mage', 'active', 'mana', 0, 30, 10,
    'Restore a share of your max mana. Cast when mana runs low.', '+3% max mana per rank'),
  def('arcane_intellect', 'Arcane Intellect', 'mage', 'passive', 'passive', 0, 0, 20,
    'Passive. Increases Intellect and maximum mana.', '+3% Intellect and +3% max mana per rank'),
  def('ice_barrier', 'Ice Barrier', 'mage', 'active', 'defense', 0.12, 25, 30,
    'A shell of ice absorbs damage for 10s.', '+2% max HP absorbed per rank'),

  def('healing_touch', 'Healing Touch', 'any', 'active', 'heal', 0.12, 15, 1,
    'Mend your wounds, restoring a share of max HP.', '+2% max HP healed per rank'),
  def('smite', 'Smite', 'any', 'active', 'damage', 0.08, 10, 5,
    'Call down holy power on your foe.', '+13% spell damage per rank'),
];

export const CLASS_ABILITY_IDS: Record<ClassId, string[]> = {
  warrior: ABILITIES.filter(a => a.classId === 'warrior').map(a => a.id),
  rogue: ABILITIES.filter(a => a.classId === 'rogue').map(a => a.id),
  mage: ABILITIES.filter(a => a.classId === 'mage').map(a => a.id),
};

export function getAbility(id: string): AbilityDef | undefined {
  return ABILITIES.find(a => a.id === id);
}

/** The class's five skills followed by the universal ones. */
export function abilitiesForClass(classId: ClassId): AbilityDef[] {
  return ABILITIES.filter(a => a.classId === classId || a.classId === 'any');
}

export function isClassId(v: unknown): v is ClassId {
  return v === 'warrior' || v === 'rogue' || v === 'mage';
}

/**
 * Effective rank: 0 until the unlock level, then rank 1 for free; points spent raise
 * it to the max of 10.
 */
export function abilityRank(id: string, playerLevel: number, skillLevels: Record<string, number> | undefined): number {
  const a = getAbility(id);
  if (!a || playerLevel < a.unlockLevel) return 0;
  const stored = Math.floor(skillLevels?.[id] ?? 1);
  return Math.max(1, Math.min(a.maxLevel, stored));
}

export function manaCostFor(def: AbilityDef, level: number): number {
  return Math.round(def.manaCostPct * TUNING.costScale * 30 * Math.max(1, level));
}

export function manaRegenPerSecond(level: number, spirit: number): number {
  return Math.max(0, spirit) * TUNING.regenPerSpirit + Math.max(1, level) * TUNING.regenPerLevel;
}

/**
 * The level the Skills feature unlocks at. Keep in step with the 'skills' entry in
 * src/app/services/feature-unlock.service.ts:48 and BALANCE.md decision 9. Duplicated here because the
 * engine cannot import an Angular service.
 */
export const SKILLS_UNLOCK_LEVEL = 50;

export interface ClassPassiveBonuses {
  stats: Partial<Record<'Strength' | 'Intellect' | 'Armor', { flat: number; percent: number }>>;
  /** Percentage points added to crit and dodge chance. */
  critChance: number;
  dodgeChance: number;
  /** Added to the crit damage multiplier (0.25 = +25%). */
  critDamage: number;
  maxManaPercent: number;
  spellDamagePercent: number;
  /** Multiplier on the player's weapon (physical) damage (0.10 = +10%). */
  physicalDamagePercent: number;
}

/** Class passives (class.model) plus passive skills, as bonus channels. */
export function passiveBonuses(classId: ClassId, rank: (id: string) => number, level: number): ClassPassiveBonuses {
  const out: ClassPassiveBonuses = { stats: {}, critChance: 0, dodgeChance: 0, critDamage: 0, maxManaPercent: 0, spellDamagePercent: 0, physicalDamagePercent: 0 };
  if (classId === 'warrior') {
    out.stats.Armor = { flat: 0, percent: TUNING.warriorArmorPct };
    if (level < SKILLS_UNLOCK_LEVEL) out.physicalDamagePercent += TUNING.warriorEarlyPhysicalPct;
    const r = rank('masterful_strikes');
    if (r > 0) out.stats.Strength = { flat: 0, percent: at(TUNING.masterful_strikes.strPct, r) };
  } else if (classId === 'rogue') {
    out.critChance += TUNING.rogueCrit;
    out.dodgeChance += TUNING.rogueDodge;
    const r = rank('keen_eye');
    if (r > 0) {
      out.critChance += at(TUNING.keen_eye.crit, r);
      out.critDamage += at(TUNING.keen_eye.critDmg, r);
    }
  } else {
    out.maxManaPercent += TUNING.mageManaPct;
    out.spellDamagePercent += TUNING.mageSpellPct;
    const r = rank('arcane_intellect');
    if (r > 0) {
      out.stats.Intellect = { flat: 0, percent: at(TUNING.arcane_intellect.intPct, r) };
      out.maxManaPercent += at(TUNING.arcane_intellect.manaPct, r);
    }
  }
  return out;
}

export interface AbilityContext {
  classId: ClassId;
  level: number;
  skillLevels: Record<string, number>;
  maxHp: number;
  maxMana: number;
  /** Average weapon hit with the Strength bonus. */
  physicalHit: number;
  /** Average weapon hit with the Intellect bonus and spell passives. */
  spellHit: number;
}

/** Everything the player can use in a fight, as engine specs. Locked skills are left out. */
export function buildAbilitySpecs(ctx: AbilityContext): AbilitySpec[] {
  const specs: AbilitySpec[] = [];
  const P = Math.max(1, ctx.physicalHit);
  const S = Math.max(1, ctx.spellHit);
  for (const a of abilitiesForClass(ctx.classId)) {
    const r = abilityRank(a.id, ctx.level, ctx.skillLevels);
    if (r <= 0) continue;
    const effects = effectsFor(a.id, r, P, S, ctx);
    if (!effects) continue;
    specs.push({
      id: a.id, name: a.name, role: a.role,
      manaCost: manaCostFor(a, ctx.level),
      cooldownSeconds: a.cooldown,
      passive: a.kind === 'passive',
      hpThreshold: a.id === 'second_wind' ? TUNING.second_wind.threshold : undefined,
      effects
    });
  }
  return specs;
}

function effectsFor(id: string, r: number, P: number, S: number, ctx: AbilityContext): AbilityEffect[] | null {
  const T = TUNING;
  const hp = ctx.maxHp;
  switch (id) {
    case 'heroic_strike': return [{ kind: 'damage', amount: Math.round(P * at(T.heroic_strike.dmg, r)) }];
    case 'iron_defense': return [{ kind: 'shield', amount: Math.round(hp * at(T.iron_defense.shield, r)), duration: T.iron_defense.duration }];
    case 'battle_shout': return [{ kind: 'haste', pct: at(T.battle_shout.haste, r), duration: T.battle_shout.duration }];
    case 'second_wind': return [{ kind: 'heal', amount: Math.round(hp * at(T.second_wind.heal, r)) }];
    case 'backstab': return [{ kind: 'damage', amount: Math.round(P * at(T.backstab.dmg, r)), guaranteedCrit: true }];
    case 'poison_blade': {
      const total = P * at(T.poison_blade.dmg, r);
      return [{ kind: 'dot', perTick: Math.max(1, Math.round(total / T.poison_blade.ticks)), ticks: T.poison_blade.ticks, interval: T.poison_blade.interval }];
    }
    case 'evasive_maneuvers': return [{ kind: 'dodge', chance: Math.min(0.9, at(T.evasive_maneuvers.dodge, r)), duration: T.evasive_maneuvers.duration }];
    case 'shadowstep': return [
      { kind: 'damage', amount: Math.round(P * at(T.shadowstep.dmg, r)) },
      { kind: 'haste', pct: T.shadowstep.haste, duration: T.shadowstep.duration }
    ];
    case 'fireball': return [{ kind: 'damage', amount: Math.round(S * at(T.fireball.dmg, r)) }];
    case 'frost_nova': return [
      { kind: 'damage', amount: Math.round(S * at(T.frost_nova.dmg, r)) },
      { kind: 'slow', pct: Math.min(0.8, at(T.frost_nova.slow, r)), duration: T.frost_nova.duration }
    ];
    case 'mana_surge': return [{ kind: 'mana', amount: Math.round(ctx.maxMana * at(T.mana_surge.mana, r)) }];
    case 'ice_barrier': return [{ kind: 'shield', amount: Math.round(hp * at(T.ice_barrier.shield, r)), duration: T.ice_barrier.duration }];
    case 'healing_touch': return [{ kind: 'heal', amount: Math.round(hp * at(T.healing_touch.heal, r)) }];
    case 'smite': return [{ kind: 'damage', amount: Math.round(S * at(T.smite.dmg, r)) }];
    default: return null; // stat passives
  }
}
