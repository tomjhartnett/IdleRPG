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

/** Icon pool per item type (weapon type, or equipment slot for armour/accessories). */
export const ITEM_ICON_POOLS: Record<string, ItemIcon[]> = {
  'Sword': wpn('longsword', 'broadsword', 'scimitar', 'claymore', 'rapier', 'cutlass', 'falchion', 'khopesh'),
  'Dagger': wpn('dagger', 'kris', 'stiletto', 'dirk', 'kukri', 'main_gauche'),
  'Offhand Dagger': wpn('dagger', 'kris', 'stiletto', 'dirk', 'kukri', 'main_gauche'),
  'Mace': wpn('mace', 'warhammer', 'morningstar', 'flail', 'war_club', 'scepter', 'maul'),
  'Shield': shd('heater_shield', 'round_shield', 'buckler', 'kite_shield', 'tower_shield', 'targe'),
  'Head': arm('great_helm', 'hood', 'circlet', 'coif'),
  'Shoulders': arm('pauldron', 'spaulder', 'shoulderguard'),
  'Chest': arm('breastplate', 'hauberk', 'robe'),
  'Wrists': arm('bracer', 'vambrace', 'wristwrap'),
  'Hands': arm('gauntlet', 'glove'),
  'Waist': arm('belt', 'girdle', 'sash'),
  'Legs': arm('legplates', 'leggings', 'kilt'),
  'Feet': arm('boots', 'sabatons', 'sandals'),
  'Neck': acc('amulet', 'pendant', 'torc', 'choker'),
  'Finger': acc('ring', 'signet', 'band'),
  'Trinket': acc('orb', 'talisman', 'totem', 'bell', 'gemstone', 'horn', 'skull', 'crystal_shard', 'medal'),
  'Back': back('cloak', 'cape', 'mantle'),
};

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
export function pickItemIcon(type: string, rand: (max: number) => number = m => Math.floor(Math.random() * m)): ItemIcon | undefined {
  const pool = ITEM_ICON_POOLS[type];
  return pool && pool.length ? pool[rand(pool.length)] : undefined;
}
