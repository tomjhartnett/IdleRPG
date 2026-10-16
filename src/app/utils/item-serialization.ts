import { Weapon, Armor, Shield, Item } from '../models/item.model';

/**
 * Item Serialization Utilities
 * Converts items to/from JSON-safe objects for save/load
 */

export interface SerializedItem {
  type: 'Weapon' | 'Armor' | 'Shield';
  name: string;
  slot: string;
  imagePath: string;
  level: number;
  rarity: string;
  reinforceLevel: number;
  ancient?: boolean;
  /** Optional: absent on saves written before Reforge Ranks existed. */
  reforgeRank?: number;

  // Set item properties
  setId?: string;
  setName?: string;

  // Weapon-specific
  minDamage?: number;
  maxDamage?: number;
  attackSpeed?: number;
  maxMinDamage?: number;
  maxMaxDamage?: number;
  maxAttackSpeed?: number;
  weaponType?: string;

  // Armor-specific
  armor?: number;
  maxArmor?: number;
  armorType?: string;

  // Common stats
  stats: Array<{ stat: string; amount: number }>;
  maxStats: Array<{ stat: string; amount: number }>;
}

/**
 * Serialize an item to a JSON-safe object
 */
export function serializeItem(item: Item): SerializedItem {
  const baseData: SerializedItem = {
    type: item instanceof Weapon ? 'Weapon' : item instanceof Armor ? 'Armor' : 'Shield',
    name: item.name,
    slot: item.slot,
    imagePath: item.imagePath,
    level: item.level,
    rarity: item.rarity,
    reinforceLevel: item.reinforceLevel,
    reforgeRank: item.reforgeRank,
    ancient: item.ancient ? true : undefined,
    stats: item.stats.map(s => ({ stat: s.stat, amount: s.amount })),
    maxStats: item.maxStats.map(s => ({ stat: s.stat, amount: s.amount })),
    setId: item.setId,
    setName: item.setName
  };

  if (item instanceof Weapon) {
    return {
      ...baseData,
      minDamage: item._minDamage,
      maxDamage: item._maxDamage,
      attackSpeed: item._attackSpeed,
      maxMinDamage: item._maxMinDamage,
      maxMaxDamage: item._maxMaxDamage,
      maxAttackSpeed: item._maxAttackSpeed,
      weaponType: item.weaponType
    };
  } else if (item instanceof Armor) {
    return {
      ...baseData,
      armor: item._armor,
      maxArmor: item._maxArmor,
      armorType: item.armorType
    };
  } else { // Shield
    const shield = item as Shield; // Shield extends DefensiveItem
    return {
      ...baseData,
      armor: shield._armor,
      maxArmor: shield._maxArmor
    };
  }
}

const isNum = (v: unknown): boolean => typeof v === 'number' && isFinite(v);
const isStatList = (v: unknown): boolean =>
  Array.isArray(v) && v.every(s => !!s && typeof s === 'object' && typeof (s as any).stat === 'string' && isNum((s as any).amount));

/**
 * Returns a reason string when the value is not a usable serialized item, otherwise null.
 * Lenient about fields that older saves lack (reforge rank, set ids, ancient flag).
 */
export function validateSerializedItem(data: unknown): string | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return 'item is not an object';
  const d = data as Record<string, unknown>;
  if (typeof d['name'] !== 'string') return 'item has no name';
  if (typeof d['slot'] !== 'string') return 'item has no slot';
  if (!isNum(d['level'])) return 'item has an invalid level';
  if (d['stats'] !== undefined && !isStatList(d['stats'])) return 'item has invalid stats';
  if (d['maxStats'] !== undefined && !isStatList(d['maxStats'])) return 'item has invalid max stats';
  if (d['reinforceLevel'] !== undefined && !isNum(d['reinforceLevel'])) return 'item has an invalid reinforce level';
  if (d['reforgeRank'] !== undefined && !isNum(d['reforgeRank'])) return 'item has an invalid reforge rank';
  if (d['type'] === 'Weapon') {
    for (const k of ['minDamage', 'maxDamage', 'attackSpeed', 'maxMinDamage', 'maxMaxDamage', 'maxAttackSpeed']) {
      if (!isNum(d[k])) return `weapon has an invalid ${k}`;
    }
  } else if (!isNum(d['armor']) || !isNum(d['maxArmor'])) {
    // Armor, or Shield (the fallback for any other type, as before).
    return 'armor has invalid armor values';
  }
  return null;
}

/**
 * Deserialize a saved item back into an Item instance.
 * Throws an Error when the data is not a well-formed serialized item.
 */
export function deserializeItem(data: SerializedItem): Item {
  const problem = validateSerializedItem(data);
  if (problem) throw new Error(`Invalid saved item: ${problem}`);
  let item: Item;

  if (data.type === 'Weapon') {
    item = new Weapon(
      data.name,
      data.slot,
      data.imagePath,
      data.minDamage!,
      data.maxDamage!,
      data.attackSpeed!,
      data.maxMinDamage!,
      data.maxMaxDamage!,
      data.maxAttackSpeed!,
      data.weaponType!,
      data.level,
      data.stats ?? [],
      data.maxStats ?? [],
      data.rarity as Item['rarity'],
      data.reinforceLevel
    );
  } else if (data.type === 'Armor') {
    item = new Armor(
      data.name,
      data.slot,
      data.imagePath,
      data.armor!,
      data.maxArmor!,
      (data.armorType as Armor['armorType'] | undefined) || 'Plate',
      data.level,
      data.stats ?? [],
      data.maxStats ?? [],
      data.rarity as Item['rarity'],
      data.reinforceLevel
    );
  } else { // Shield
    item = new Shield(
      data.name,
      data.slot,
      data.imagePath,
      data.armor!,
      data.maxArmor!,
      data.level,
      data.stats ?? [],
      data.maxStats ?? [],
      data.rarity as Item['rarity'],
      data.reinforceLevel
    );
  }

  // Reforge rank survives the rarity ladder; absent on pre-Reforge saves.
  item.reforgeRank = data.reforgeRank ?? 0;
  item.ancient = data.ancient === true;

  // Restore set item properties
  if (data.setId) {
    item.setId = data.setId;
  }
  if (data.setName) {
    item.setName = data.setName;
  }

  return item;
}

