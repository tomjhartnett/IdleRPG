import { random as rngRandom } from '../utils/rng';

/**
 * Zones (PLAN.md D14). Each 25-level band is a named zone with its own creature
 * roster and boss. Past the last zone the table cycles as "Corrupted" variants.
 *
 * The boss that guards milestone level L (L = 25, 50, ...) is the boss of the zone
 * the player is leaving, i.e. the zone that contains level L - 1. Beating it opens
 * the next zone.
 */

export interface ZoneDef {
  id: string;
  name: string;
  /** First level of the band (inclusive). */
  minLevel: number;
  /** Last level of the band (inclusive). */
  maxLevel: number;
  creatures: string[];
  boss: string;
}

export const ZONE_SPAN = 25;

export const ZONES: ZoneDef[] = [
  { id: 'greenwood', name: 'Greenwood Vale', minLevel: 1, maxLevel: 24,
    creatures: ['Timber Wolf', 'Wild Boar', 'Kobold Miner', 'Forest Spider', 'Highway Bandit', 'Dire Bear'],
    boss: 'Gnarlfang the Gnoll Chieftain' },
  { id: 'mirefen', name: 'Mirefen Marsh', minLevel: 25, maxLevel: 49,
    creatures: ['Fishman Raider', 'Bog Beast', 'Crocolisk', 'Swamp Hag', 'Plague Rat', 'Giant Toad'],
    boss: 'The Bog Mother' },
  { id: 'ashen', name: 'Ashen Barrens', minLevel: 50, maxLevel: 74,
    creatures: ['Giant Scorpion', 'Harpy', 'Centaur Raider', 'Dust Elemental', 'Hyena', 'Sandworm'],
    boss: 'Drakkar the Dragonkin' },
  { id: 'frostpeak', name: 'Frostpeak', minLevel: 75, maxLevel: 99,
    creatures: ['Yeti', 'Ice Troll', 'Snow Leopard', 'Ice Elemental', 'Mountain Giant', 'Mammoth'],
    boss: 'Rimefang the Frost Wyrm' },
  { id: 'crypts', name: 'Hollow Crypts', minLevel: 100, maxLevel: 124,
    creatures: ['Skeleton Warrior', 'Banshee', 'Ghoul', 'Vampire Bat', 'Bone Golem', 'Gargoyle'],
    boss: 'The Lich Lord' },
  { id: 'wastes', name: 'Burning Wastes', minLevel: 125, maxLevel: 149,
    creatures: ['Imp', 'Felhound', 'Fire Elemental', 'Doomguard', 'Voidwalker', 'Infernal'],
    boss: 'Azgoroth the Pit Lord' }
];

/**
 * Corrupted zones (Patch E): from level 150 on the cycle uses these rosters, built from the
 * 24 extra creatures. Four zones of five regulars plus a boss; ids start with "corrupt-".
 * Names here omit the "Corrupted" tag, which zoneForLevel adds.
 */
export const CORRUPTED_ZONES: ZoneDef[] = [
  { id: 'corrupt-sylvan', name: 'Sylvan Deep', minLevel: 150, maxLevel: 174,
    creatures: ['Treant', 'Wisp', 'Satyr', 'Owlbear', 'Giant Beetle'], boss: 'Wyvern' },
  { id: 'corrupt-sunken', name: 'Sunken Reach', minLevel: 175, maxLevel: 199,
    creatures: ['Naga', 'Lizardman', 'Giant Crab', 'Basilisk', 'Gorgon'], boss: 'Chimera' },
  { id: 'corrupt-citadel', name: 'Gloaming Citadel', minLevel: 200, maxLevel: 224,
    creatures: ['Orc', 'Ogre', 'Dwarf', 'Minotaur', 'Crystal Golem'], boss: 'Floating Eye' },
  { id: 'corrupt-tombs', name: 'Gilded Tombs', minLevel: 225, maxLevel: 249,
    creatures: ['Cyclops', 'Manticore', 'Phoenix', 'Wraith', 'Mummy'], boss: 'Vampire' }
];

/** Every zone, normal then corrupted. */
export const ALL_ZONES: ZoneDef[] = [...ZONES, ...CORRUPTED_ZONES];

/** Corruption tier at `level`: 0 before level 150, then +1 per full pass through the corrupted zones. */
export function corruptionTierForLevel(level: number): number {
  return zoneForLevel(level).cycle;
}

/** Loot multiplier step per Corruption tier (+10% each). */
export function corruptionLootMultiplier(tier: number): number {
  return 1 + 0.1 * Math.max(0, Math.floor(tier));
}

export const MAX_CORRUPTION_AFFIXES = 2;

/** Guaranteed extra affixes per encounter at a Corruption tier: 1 from tier 1, 2 from tier 4 (capped). */
export function corruptionExtraAffixes(tier: number): number {
  if (tier <= 0) return 0;
  return Math.min(MAX_CORRUPTION_AFFIXES, 1 + Math.floor((tier - 1) / 3));
}

/** Add Corruption's guaranteed affixes (distinct, from `pool`) to an encounter's affix list. */
export function addCorruptionAffixes<T>(affixes: readonly T[], tier: number, pool: readonly T[], random: () => number = rngRandom): T[] {
  const out = [...affixes];
  const free = pool.filter(a => !out.includes(a));
  for (let i = corruptionExtraAffixes(tier); i > 0 && free.length; i--) {
    out.push(free.splice(Math.floor(random() * free.length), 1)[0]);
  }
  return out;
}

// ---------------------------------------------------------------- rare spawns (Patch C)

export type RareSpawnKind = 'goblin' | 'mimic';
export const RARE_SPAWN_NAMES: Record<RareSpawnKind, string> = { goblin: 'Treasure Goblin', mimic: 'Mimic' };
/** Chance of a Treasure Goblin / Mimic per non-boss encounter. */
export const GOBLIN_CHANCE = 0.015;
export const MIMIC_CHANCE = 0.005;
/** Game seconds before an unkilled goblin escapes. */
export const GOBLIN_ESCAPE_SECONDS = 8;
export const GOBLIN_GOLD_MULTIPLIER = 10;
export const MIMIC_LOOT_LEVEL_BONUS = 5;

/** Pure roll for a non-boss encounter: one random() call decides. Mimic first (0.5%), then goblin (1.5%). */
export function rollRareSpawn(random: () => number = rngRandom): RareSpawnKind | null {
  const r = random();
  if (r < MIMIC_CHANCE) return 'mimic';
  if (r < MIMIC_CHANCE + GOBLIN_CHANCE) return 'goblin';
  return null;
}

/** A zone as it applies at a given level, including its Corrupted cycle. */
export interface ZoneAtLevel {
  zone: ZoneDef;
  /** 0 for the first pass through the table, 1+ for Corrupted cycles. */
  cycle: number;
  corrupted: boolean;
  /** Display name, e.g. "Corrupted Mirefen Marsh". */
  name: string;
  /** Display name of the boss, prefixed "Corrupted" on later cycles. */
  bossName: string;
}

/** 0-based band index: levels 1-24 are band 0, 25-49 band 1, and so on. */
export function zoneIndexForLevel(level: number): number {
  return Math.floor(Math.max(1, Math.floor(level)) / ZONE_SPAN);
}

export function zoneForLevel(level: number): ZoneAtLevel {
  const band = zoneIndexForLevel(level);
  let zone: ZoneDef;
  let cycle = 0;
  if (band < ZONES.length) {
    zone = ZONES[band];
  } else {
    const c = band - ZONES.length;
    zone = CORRUPTED_ZONES[c % CORRUPTED_ZONES.length];
    cycle = 1 + Math.floor(c / CORRUPTED_ZONES.length);
  }
  const corrupted = cycle > 0;
  const tag = cycle > 1 ? `Corrupted ${toRoman(cycle)} ` : corrupted ? 'Corrupted ' : '';
  return {
    zone,
    cycle,
    corrupted,
    name: `${tag}${zone.name}`,
    bossName: `${tag}${zone.boss}`
  };
}

/** The zone whose boss guards milestone level `level` (the zone containing level - 1). */
export function bossZoneForMilestone(level: number): ZoneAtLevel {
  return zoneForLevel(Math.max(1, level - 1));
}

/** Pick a regular creature name from the zone roster for `level`. */
export function rollCreature(level: number, random: () => number = rngRandom): string {
  const { zone } = zoneForLevel(level);
  const creature = zone.creatures[Math.floor(random() * zone.creatures.length)];
  return creature;
}

function toRoman(n: number): string {
  const numerals: Array<[number, string]> = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  let rest = n;
  for (const [value, glyph] of numerals) {
    while (rest >= value) { out += glyph; rest -= value; }
  }
  return out;
}
