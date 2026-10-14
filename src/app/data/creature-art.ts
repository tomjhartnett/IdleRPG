import { ZONES } from '../engine/zones';

/** Creature art ids that have a file at assets/gen/creatures/crt_<id>.webp. Add an id here when its art lands. */
export const KNOWN_CREATURE_ART: ReadonlySet<string> = new Set([
  'banshee', 'bat', 'cultist', 'dire_bear', 'doomguard', 'felhound', 'fire_elemental', 'gargoyle', 'ghoul',
  'giant_toad', 'golem', 'imp', 'infernal', 'lich', 'mammoth', 'mimic', 'pit_lord', 'sandworm', 'skeleton',
  'treasure_goblin', 'voidwalker'
]);

/** Roster names whose art id is not simply the snake_case of the name. */
const ID_OVERRIDES: Record<string, string> = {
  'Skeleton Warrior': 'skeleton',
  'The Lich Lord': 'lich',
  'Azgoroth the Pit Lord': 'pit_lord',
  'The Bog Mother': 'bog_mother',
  'Gnarlfang the Gnoll Chieftain': 'gnarlfang',
  'Drakkar the Dragonkin': 'drakkar',
  'Rimefang the Frost Wyrm': 'rimefang'
};

export const FALLBACK_IMAGE_COUNT = 7;
export const HERO_IDS = ['warrior', 'rogue', 'mage'] as const;

function snake(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

/** Every roster creature and boss name from the zone table. */
export function allRosterNames(): string[] {
  return ZONES.flatMap(z => [...z.creatures, z.boss]);
}

/** Strip the "Corrupted" / "Corrupted II" prefix a later zone cycle adds. */
function stripCorrupted(name: string): string {
  return name.replace(/^Corrupted(\s+[IVX]+)?\s+/, '');
}

/** The art id for a monster name (roster name, possibly prefixed or suffixed), or null when it has no art yet. */
export function creatureArtId(name: string): string | null {
  const base = stripCorrupted(name ?? '');
  const roster = allRosterNames().find(n => base === n || base.includes(n));
  const id = ID_OVERRIDES[roster ?? base] ?? snake(roster ?? base);
  return KNOWN_CREATURE_ART.has(id) ? id : null;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Portrait URL for a monster: generated art when present, else a deterministic old monster_<n>.jfif. */
export function creatureImageUrl(name: string): string {
  const id = creatureArtId(name);
  if (id) return `assets/gen/creatures/crt_${id}.webp`;
  return `assets/images/monster_${(hash(stripCorrupted(name ?? '')) % FALLBACK_IMAGE_COUNT) + 1}.jfif`;
}

export function heroImageUrl(heroClassId: string): string {
  const id = (HERO_IDS as readonly string[]).includes(heroClassId) ? heroClassId : 'warrior';
  return `assets/gen/creatures/hero_${id}.webp`;
}
