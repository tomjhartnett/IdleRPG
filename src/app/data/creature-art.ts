import { ALL_ZONES, RARE_SPAWN_NAMES } from '../engine/zones';

/** Creature art ids that have a file at assets/gen/creatures/crt_<id>.webp (keep in step with the folder; the spec checks every roster name maps into it). */
export const KNOWN_CREATURE_ART: ReadonlySet<string> = new Set([
  'bandit',
  'banshee',
  'basilisk',
  'bat',
  'beetle',
  'bog_beast',
  'centaur',
  'chimera',
  'crab',
  'crocolisk',
  'crystal_golem',
  'cultist',
  'cyclops',
  'dire_bear',
  'doomguard',
  'dragonkin',
  'dust_elemental',
  'dwarf',
  'felhound',
  'fire_elemental',
  'fishman',
  'floating_eye',
  'forest_spider',
  'frost_wyrm',
  'gargoyle',
  'ghoul',
  'giant_toad',
  'gnoll_chieftain',
  'golem',
  'gorgon',
  'hag',
  'harpy',
  'hyena',
  'ice_elemental',
  'ice_troll',
  'imp',
  'infernal',
  'kobold',
  'lich',
  'lizardman',
  'mammoth',
  'manticore',
  'mimic',
  'minotaur',
  'mountain_giant',
  'mummy',
  'naga',
  'ogre',
  'orc',
  'owlbear',
  'phoenix',
  'pit_lord',
  'plague_rat',
  'sandworm',
  'satyr',
  'scorpion',
  'skeleton',
  'snow_leopard',
  'swamp_horror',
  'timber_wolf',
  'treant',
  'treasure_goblin',
  'vampire',
  'voidwalker',
  'wild_boar',
  'wisp',
  'wraith',
  'wyvern',
  'yeti'
]);

/** Roster names whose art id is not simply the snake_case of the name. */
const ID_OVERRIDES: Record<string, string> = {
  'Kobold Miner': 'kobold',
  'Highway Bandit': 'bandit',
  'Fishman Raider': 'fishman',
  'Swamp Hag': 'hag',
  'Giant Scorpion': 'scorpion',
  'Centaur Raider': 'centaur',
  'Vampire Bat': 'bat',
  'Bone Golem': 'golem',
  'Giant Beetle': 'beetle',
  'Giant Crab': 'crab',
  'Skeleton Warrior': 'skeleton',
  'The Lich Lord': 'lich',
  'Azgoroth the Pit Lord': 'pit_lord',
  'The Bog Mother': 'swamp_horror',
  'Gnarlfang the Gnoll Chieftain': 'gnoll_chieftain',
  'Drakkar the Dragonkin': 'dragonkin',
  'Rimefang the Frost Wyrm': 'frost_wyrm'
};

export const FALLBACK_IMAGE_COUNT = 7;
export const HERO_IDS = ['warrior', 'rogue', 'mage'] as const;

function snake(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

/** Every roster creature and boss name from the zone table. */
export function allRosterNames(): string[] {
  return [...ALL_ZONES.flatMap(z => [...z.creatures, z.boss]), ...Object.values(RARE_SPAWN_NAMES)];
}

/** Strip the "Corrupted" / "Corrupted II" prefix a later zone cycle adds. */
function stripCorrupted(name: string): string {
  return name.replace(/^Corrupted(\s+[IVX]+)?\s+/, '');
}

/** The art id for a monster name (roster name, possibly prefixed or suffixed), or null when it has no art yet. */
export function creatureArtId(name: string): string | null {
  const base = stripCorrupted(name ?? '');
  const roster = allRosterNames()
    .filter(n => base === n || new RegExp(`\\b${n}\\b`).test(base))
    .sort((x, y) => y.length - x.length)[0];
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
