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
    creatures: ['Timber Wolf', 'Wild Boar', 'Kobold Miner', 'Forest Spider', 'Highway Bandit'],
    boss: 'Gnarlfang the Gnoll Chieftain' },
  { id: 'mirefen', name: 'Mirefen Marsh', minLevel: 25, maxLevel: 49,
    creatures: ['Fishman Raider', 'Bog Beast', 'Crocolisk', 'Swamp Hag', 'Plague Rat'],
    boss: 'The Bog Mother' },
  { id: 'ashen', name: 'Ashen Barrens', minLevel: 50, maxLevel: 74,
    creatures: ['Giant Scorpion', 'Harpy', 'Centaur Raider', 'Dust Elemental', 'Hyena'],
    boss: 'Drakkar the Dragonkin' },
  { id: 'frostpeak', name: 'Frostpeak', minLevel: 75, maxLevel: 99,
    creatures: ['Yeti', 'Ice Troll', 'Frost Wolf', 'Ice Elemental', 'Mountain Giant'],
    boss: 'Rimefang the Frost Wyrm' },
  { id: 'crypts', name: 'Hollow Crypts', minLevel: 100, maxLevel: 124,
    creatures: ['Skeleton Warrior', 'Banshee', 'Ghoul', 'Cultist', 'Gargoyle'],
    boss: 'The Lich Lord' },
  { id: 'wastes', name: 'Burning Wastes', minLevel: 125, maxLevel: 149,
    creatures: ['Imp', 'Felhound', 'Fire Elemental', 'Doomguard', 'Succubus'],
    boss: 'Azgoroth the Pit Lord' }
];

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
  const cycle = Math.floor(band / ZONES.length);
  const zone = ZONES[band % ZONES.length];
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
export function rollCreature(level: number, random: () => number = Math.random): string {
  const { zone, corrupted } = zoneForLevel(level);
  const creature = zone.creatures[Math.floor(random() * zone.creatures.length)];
  return corrupted ? `Corrupted ${creature}` : creature;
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
