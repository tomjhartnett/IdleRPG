/**
 * Single map from game concepts to painted art. Paths are relative to /assets/
 * (e.g. "gen/items/weapons/wpn_scimitar.webp"). Old saves keep bare names like
 * "Sword_1.jpg", which live in /assets/images/; use assetUrl() to resolve either.
 */

export interface ItemIcon {
  /** Icon id, e.g. "scimitar". */
  id: string;
  /** Display noun used in item names, e.g. "Scimitar". */
  noun: string;
  /** Path relative to /assets/. */
  path: string;
}

import { EXTRA_ITEM_ART } from './item-art-extra';
import { random } from '../utils/rng';

const GEN = 'gen/';

function icon(folder: string, prefix: string, id: string): ItemIcon {
  const noun = id.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  return {id, noun, path: `${GEN}items/${folder}/${prefix}_${id}.webp`};
}

const wpn = (...ids: string[]) => ids.map(i => icon('weapons', 'wpn', i));
// Three shield images are in the weapons folder, three in accessories.
const shd = (...ids: string[]) => ids.map(i => icon(['heater_shield', 'round_shield', 'buckler'].includes(i) ? 'weapons' : 'accessories', 'shd', i));
const arm = (...ids: string[]) => ids.map(i => icon('armor', 'arm', i));
const acc = (...ids: string[]) => ids.map(i => icon('accessories', 'acc', i));
const back = (...ids: string[]) => ids.map(i => icon('accessories', 'back', i));

export type ArmorType = 'Cloth' | 'Leather' | 'Mail' | 'Plate';
export const ARMOR_TYPES: ArmorType[] = ['Cloth', 'Leather', 'Mail', 'Plate'];
export const ARMOR_SLOTS = ['Head', 'Shoulders', 'Chest', 'Wrists', 'Hands', 'Waist', 'Legs', 'Feet'];

/**
 * Armour icons by type then slot. Where a type has no icon of its own, the closest is reused:
 * Shoulders: spaulder (leather, spikes) = Leather and Cloth; shoulderguard (bone and leather) = Mail.
 * Chest: Leather reuses hauberk (no leather chest art). Wrists: Mail reuses vambrace.
 * Legs: Cloth reuses leggings. Hands/Waist/Feet: Mail shares the Plate icon (gauntlet, girdle, sabatons).
 */
export const ARMOR_ICON_POOLS: Record<ArmorType, Record<string, ItemIcon[]>> = {
  Plate: {Head: arm('great_helm'), Shoulders: arm('pauldron'), Chest: arm('breastplate'), Wrists: arm('vambrace'), Hands: arm('gauntlet'), Waist: arm('girdle'), Legs: arm('legplates'), Feet: arm('sabatons')},
  Mail: {Head: arm('coif'), Shoulders: arm('shoulderguard'), Chest: arm('hauberk'), Wrists: arm('vambrace'), Hands: arm('gauntlet'), Waist: arm('girdle'), Legs: arm('kilt'), Feet: arm('sabatons')},
  Leather: {Head: arm('hood'), Shoulders: arm('spaulder'), Chest: arm('hauberk'), Wrists: arm('bracer'), Hands: arm('glove'), Waist: arm('belt'), Legs: arm('leggings'), Feet: arm('boots')},
  Cloth: {Head: arm('circlet'), Shoulders: arm('spaulder'), Chest: arm('robe'), Wrists: arm('wristwrap'), Hands: arm('glove'), Waist: arm('sash'), Legs: arm('leggings'), Feet: arm('sandals')},
};


const titleCase = (s: string) => s.split(/[_\s]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const extraIcon = (e: { id: string; path: string; noun: string }): ItemIcon => ({ id: e.id, noun: titleCase(e.noun), path: e.path });

/**
 * Stand-ins used before the second art batch: an icon of another type reused where a type had
 * none of its own. Dropped now that every type has its own art for every slot.
 */
const REUSED: Partial<Record<ArmorType, Record<string, string[]>>> = {
  Cloth: { Shoulders: ['spaulder'], Legs: ['leggings'], Hands: ['glove'] },
  Leather: { Chest: ['hauberk'] },
  Mail: { Wrists: ['vambrace'], Hands: ['gauntlet'], Waist: ['girdle'], Feet: ['sabatons'] },
};
for (const e of EXTRA_ITEM_ART) {
  if (!ARMOR_SLOTS.includes(e.slot) || !e.type) continue;
  const pool = ARMOR_ICON_POOLS[e.type as ArmorType]?.[e.slot];
  if (pool && !pool.some(i => i.id === e.id)) pool.push(extraIcon(e));
}
for (const [type, slots] of Object.entries(REUSED) as [ArmorType, Record<string, string[]>][]) {
  for (const [slot, ids] of Object.entries(slots)) {
    const pool = ARMOR_ICON_POOLS[type][slot];
    if (pool.length > ids.length) ARMOR_ICON_POOLS[type][slot] = pool.filter(i => !ids.includes(i.id));
  }
}

function unionIcons(slot: string): ItemIcon[] {
  const out: ItemIcon[] = [];
  for (const t of ARMOR_TYPES) for (const i of ARMOR_ICON_POOLS[t][slot]) if (!out.some(o => o.id === i.id)) out.push(i);
  return out;
}

/** Icon pool per item type (weapon type, or equipment slot for armour/accessories). */
export const ITEM_ICON_POOLS: Record<string, ItemIcon[]> = {
  'Sword': wpn('longsword', 'broadsword', 'scimitar', 'claymore', 'rapier', 'cutlass', 'falchion', 'khopesh'),
  'Dagger': wpn('dagger', 'kris', 'stiletto', 'dirk', 'kukri', 'main_gauche'),
  'Offhand Dagger': wpn('dagger', 'kris', 'stiletto', 'dirk', 'kukri', 'main_gauche'),
  'Mace': wpn('mace', 'warhammer', 'morningstar', 'flail', 'war_club', 'scepter', 'maul'),
  'Shield': shd('heater_shield', 'round_shield', 'buckler', 'kite_shield', 'tower_shield', 'targe'),
  // Armour slots: every icon of any armour type (the per-type pools are ARMOR_ICON_POOLS).
  ...Object.fromEntries(ARMOR_SLOTS.map(slot => [slot, unionIcons(slot)])),
  'Neck': acc('amulet', 'pendant', 'torc', 'choker'),
  'Finger': acc('ring', 'signet', 'band'),
  'Trinket': acc('orb', 'talisman', 'totem', 'bell', 'gemstone', 'horn', 'skull', 'crystal_shard', 'medal'),
  'Back': back('cloak', 'cape', 'mantle'),
};

// Second-batch weapons, shields and accessories join their pools (a dagger also arms the off hand).
for (const e of EXTRA_ITEM_ART) {
  if (ARMOR_SLOTS.includes(e.slot)) continue;
  const keys = e.slot === 'Main Hand' ? (e.type === 'Dagger' ? ['Dagger', 'Offhand Dagger'] : [e.type ?? ''])
    : e.slot === 'Off Hand' ? ['Shield'] : [e.slot];
  for (const key of keys) {
    const pool = ITEM_ICON_POOLS[key];
    if (pool && !pool.some(i => i.id === e.id)) pool.push(extraIcon(e));
  }
}

/** Relic id (see RelicManagerService) to icon file stem. */
export const RELIC_ICONS: Record<string, string> = {
  r1: 'rel_totem_of_precision',
  r2: 'rel_idol_of_fortitude',
  r3: 'rel_sunstone',
  r4: 'rel_moonlace_charm',
  r5: 'rel_greed_coin',
  r8: 'rel_scroll_of_learning',
  r9: 'rel_phoenix_feather',
  r10: 'rel_ember_crest',
  r11: 'rel_keystone_of_swiftness',
  r12: 'rel_vial_of_vitality',
  r13: 'rel_shard_of_shielding',
  r14: 'rel_seal_of_essence',
  r15: 'rel_banner_of_titans',
  r16: 'rel_codex_of_fortune',
  r20: 'rel_prism_of_mastery',
};

export type CurrencyKey = 'gold' | 'research' | 'setToken' | 'prestige' | 'skillPoint' | 'reforge' | 'chest' | 'bounty' | 'achievement';

export const CURRENCY_ICONS: Record<CurrencyKey, string> = {
  gold: `${GEN}relics/cur_gold.webp`,
  research: `${GEN}relics/cur_research.webp`,
  setToken: `${GEN}relics/cur_set_token.webp`,
  prestige: `${GEN}relics/cur_prestige.webp`,
  skillPoint: `${GEN}relics/cur_skill_point.webp`,
  reforge: `${GEN}relics/cur_reforge.webp`,
  chest: `${GEN}relics/cur_chest.webp`,
  bounty: `${GEN}relics/cur_bounty.webp`,
  achievement: `${GEN}relics/cur_achievement.webp`,
};

/** Path (relative to /assets/) for a relic id, or undefined when it has no art. */
export function relicIconPath(relicId: string): string | undefined {
  const f = RELIC_ICONS[relicId];
  return f ? `${GEN}relics/${f}.webp` : undefined;
}

export function currencyIconPath(key: CurrencyKey): string {
  return CURRENCY_ICONS[key];
}

/** Resolve a stored path to a URL: new "gen/..." art, or an old bare "Sword_1.jpg" name. */
export function assetUrl(path: string): string {
  return path.startsWith(GEN) ? `/assets/${path}` : `/assets/images/${path}`;
}

/** Pick a random icon from the pool for an item type; undefined if the type has no pool. */
export function pickItemIcon(type: string, rand: (max: number) => number = m => Math.floor(random() * m)): ItemIcon | undefined {
  const pool = ITEM_ICON_POOLS[type];
  return pool && pool.length ? pool[rand(pool.length)] : undefined;
}

/** Pick a random icon for an armour piece of this type and slot. */
export function pickArmorIcon(armorType: string, slot: string, rand: (max: number) => number = m => Math.floor(random() * m)): ItemIcon | undefined {
  const pool = ARMOR_ICON_POOLS[armorType as ArmorType]?.[slot];
  return pool && pool.length ? pool[rand(pool.length)] : undefined;
}

/** True when the stored image path is one of this armour type's icons for the slot. */
export function armorIconFits(armorType: string, slot: string, imagePath: string): boolean {
  return !!ARMOR_ICON_POOLS[armorType as ArmorType]?.[slot]?.some(i => i.path === imagePath);
}
