/**
 * Set Item Vault System
 *
 * Stores the highest level version of each set piece collected by the player.
 * Allows swapping between equipped and vaulted set items.
 * Auto-upgrades set items when higher level non-set items are equipped.
 */

import { setMasteryLevels } from './item-set.model';
import { Item } from './item.model';
import { serializeItem, deserializeItem, SerializedItem } from '../utils/item-serialization';
import { random } from '../utils/rng';

/**
 * Vault storage structure: setId -> slot -> Item
 */
export interface SetVaultData {
  [setId: string]: {
    [slot: string]: Item | null;
  };
}

/**
 * Complete vault with metadata
 */
export interface SetVault {
  sets: SetVaultData;
  /** Set mastery per set id: level and xp (kills) into the current level. Absent in old saves. */
  mastery?: { [setId: string]: { level: number; xp: number } };
  lastModified: number;
}

/**
 * Create empty vault
 */
export function createEmptyVault(): SetVault {
  return {
    sets: {},
    lastModified: Date.now()
  };
}

/**
 * Add or upgrade a set item in the vault
 * Returns true if item was added/upgraded
 */
export function addOrUpgradeSetItem(vault: SetVault, item: Item): boolean {
  if (!item.setId) {
    return false; // Not a set item
  }

  // Initialize set storage if needed
  if (!vault.sets[item.setId]) {
    vault.sets[item.setId] = {};
  }

  const existingItem = vault.sets[item.setId][item.slot];

  // Add if slot is empty or upgrade if higher level
  if (!existingItem || item.level > existingItem.level) {
    vault.sets[item.setId][item.slot] = deepCopyItem(item);
    vault.lastModified = Date.now();
    return true;
  }

  return false;
}

/**
 * Get a set item from the vault
 * Returns a deep copy to prevent external modification
 */
export function getSetItem(vault: SetVault, setId: string, slot: string): Item | null {
  if (!vault.sets[setId]) {
    return null;
  }
  const item = vault.sets[setId][slot];
  return item ? deepCopyItem(item) : null;
}

/**
 * Get all items for a specific set
 * Returns deep copies to prevent external modification
 */
export function getSetItems(vault: SetVault, setId: string): Map<string, Item> {
  const items = new Map<string, Item>();

  if (vault.sets[setId]) {
    Object.entries(vault.sets[setId]).forEach(([slot, item]) => {
      if (item) {
        items.set(slot, deepCopyItem(item));
      }
    });
  }

  return items;
}

/**
 * Get all set IDs stored in vault
 */
export function getStoredSetIds(vault: SetVault): string[] {
  return Object.keys(vault.sets);
}

/**
 * Swap a vaulted set item with equipped item
 * Returns the item that was unequipped (to potentially vault)
 */
export function swapSetItem(
  vault: SetVault,
  setId: string,
  slot: string,
  equippedItem: Item | null
): Item | null {
  const vaultedItem = getSetItem(vault, setId, slot);

  if (!vaultedItem) {
    return null; // Nothing in vault to swap
  }

  // Put vaulted item in play
  const itemToEquip = deepCopyItem(vaultedItem);

  // If the equipped item is a set item it takes the vault slot, whatever its level, so the
  // piece being swapped out keeps its own level and reinforcement (deepCopy preserves both).
  // The equipped copy above keeps the reinforcement of the vaulted piece.
  if (equippedItem && equippedItem.setId) {
    if (!vault.sets[equippedItem.setId]) {
      vault.sets[equippedItem.setId] = {};
    }
    vault.sets[equippedItem.setId][equippedItem.slot] = deepCopyItem(equippedItem);
    vault.lastModified = Date.now();
  }

  return itemToEquip;
}

/**
 * Upgrade vault set item to new level if higher
 * Used when a non-set item is equipped in a slot that has a set item
 */
export function upgradeVaultSetItemLevel(
  vault: SetVault,
  setId: string,
  slot: string,
  newLevel: number
): boolean {
  // Access vault directly to modify in place
  if (!vault.sets[setId] || !vault.sets[setId][slot]) {
    return false;
  }

  const vaultedItem = vault.sets[setId][slot]!;

  if (newLevel > vaultedItem.level) {
    // Upgrade the set item to the new level
    // This maintains set bonuses while benefiting from higher level stats
    vaultedItem.level = newLevel;

    // Recalculate stats for new level
    // Note: This assumes the item has methods to recalculate stats
    // The actual implementation will depend on item generation logic
    vault.lastModified = Date.now();
    return true;
  }

  return false;
}

/**
 * Deep copy an item (prevent reference issues)
 */
function deepCopyItem(item: Item): Item {
  // Use JSON to create a completely independent copy
  const serialized = JSON.stringify(item);
  const copy = JSON.parse(serialized);

  // Restore the prototype chain to maintain methods
  Object.setPrototypeOf(copy, Object.getPrototypeOf(item));

  return copy;
}

/**
 * Serialize vault for storage
 */
export function serializeVault(vault: SetVault): any {
  const sets: { [setId: string]: { [slot: string]: SerializedItem | null } } = {};
  Object.entries(vault.sets).forEach(([setId, slots]) => {
    sets[setId] = {};
    Object.entries(slots).forEach(([slot, item]) => {
      sets[setId][slot] = item ? serializeItem(item) : null;
    });
  });
  return { sets, mastery: vault.mastery, lastModified: vault.lastModified };
}

/**
 * Deserialize vault from storage
 */
export function deserializeVault(data: any): SetVault {
  if (!data || !data.sets) {
    const empty = createEmptyVault();
    publishMastery(empty);
    return empty;
  }

  const vault: SetVault = {
    sets: {},
    mastery: sanitizeMastery(data.mastery),
    lastModified: data.lastModified || Date.now()
  };

  // Restore items with prototypes
  Object.entries(data.sets).forEach(([setId, slots]: [string, any]) => {
    vault.sets[setId] = {};

    Object.entries(slots).forEach(([slot, itemData]: [string, any]) => {
      if (itemData) {
        try {
          vault.sets[setId][slot] = deserializeItem(toSerialized(itemData));
        } catch (e) {
          console.warn(`Skipping unreadable vault item ${setId}/${slot}`, e);
        }
      }
    });
  });

  publishMastery(vault);
  return vault;
}

function sanitizeMastery(m: any): SetVault['mastery'] {
  const out: NonNullable<SetVault['mastery']> = {};
  if (m && typeof m === 'object') {
    for (const [id, v] of Object.entries<any>(m)) {
      out[id] = { level: Math.max(0, Math.floor(Number(v?.level) || 0)), xp: Math.max(0, Number(v?.xp) || 0) };
    }
  }
  return out;
}

/** Make the vault's mastery levels visible to the set bonus maths. */
export function publishMastery(vault: SetVault): void {
  const levels: Record<string, number> = {};
  Object.entries(vault.mastery ?? {}).forEach(([id, v]) => { levels[id] = v.level; });
  setMasteryLevels(levels);
}

/**
 * Older saves stored the raw item object without a `type` tag. Infer the subclass from its fields.
 */
function toSerialized(d: any): SerializedItem {
  if (d.type === 'Weapon' || d.type === 'Armor' || d.type === 'Shield') {
    return d as SerializedItem;
  }
  const base = { ...d, reinforceLevel: d.reinforceLevel ?? 0 };
  if (d._minDamage !== undefined) {
    return { ...base, type: 'Weapon', minDamage: d._minDamage, maxDamage: d._maxDamage, attackSpeed: d._attackSpeed,
      maxMinDamage: d._maxMinDamage, maxMaxDamage: d._maxMaxDamage, maxAttackSpeed: d._maxAttackSpeed } as SerializedItem;
  }
  const type = d.armorType !== undefined ? 'Armor' : 'Shield';
  return { ...base, type, armor: d._armor, maxArmor: d._maxArmor } as SerializedItem;
}

/** Set tokens spent on one random set piece roll. */
export const SET_ROLL_COST = 8;

export interface UnownedSetPiece { setId: string; slot: string; }

/**
 * Every set piece the player does not own: not in the vault and not worn.
 * Takes the sets as plain {id, slots} so it stays free of the set data module.
 */
export function listUnownedSetPieces(
  vault: SetVault,
  equipped: Map<string, { setId?: string } | null | undefined> | undefined,
  sets: { id: string; slots: string[] }[]
): UnownedSetPiece[] {
  const out: UnownedSetPiece[] = [];
  for (const set of sets) {
    for (const slot of set.slots) {
      const worn = equipped?.get(slot);
      if (worn && worn.setId === set.id) continue;
      if (getSetItem(vault, set.id, slot)) continue;
      out.push({ setId: set.id, slot });
    }
  }
  return out;
}

/** Every set whose 6 pieces are all owned (vault or worn). */
export function completedSetIds(
  vault: SetVault,
  equipped: Map<string, { setId?: string } | null | undefined> | undefined,
  sets: { id: string; slots: string[] }[]
): string[] {
  const unowned = new Set(listUnownedSetPieces(vault, equipped, sets).map(p => p.setId));
  return sets.filter(s => !unowned.has(s.id)).map(s => s.id);
}

export type SetRoll =
  | { kind: 'new'; setId: string; slot: string }
  | { kind: 'ancient'; setId: string; slot: string };

/**
 * Decide what a set-token roll produces. Rule: while any piece is unowned the roll always gives a
 * random unowned piece (even if some sets are complete). Once everything is owned, it makes an
 * Ancient copy of a random piece of a completed set, preferring pieces that are not Ancient yet.
 * Returns null when there is nothing to roll (no sets complete and nothing unowned is impossible
 * in practice, but covers empty data). rng returns [0,1).
 */
export function chooseSetRoll(
  vault: SetVault,
  equipped: Map<string, (Item | { setId?: string; ancient?: boolean }) | null | undefined> | undefined,
  sets: { id: string; slots: string[] }[],
  rng: () => number = random,
  allowAncient = true
): SetRoll | null {
  const unowned = listUnownedSetPieces(vault, equipped, sets);
  if (unowned.length > 0) {
    // Pity pick: favour the incomplete set with the most pieces already owned (ties random).
    // With nothing owned in any set, every missing piece is equally likely.
    const missingBySet = new Map<string, UnownedSetPiece[]>();
    for (const u of unowned) {
      const list = missingBySet.get(u.setId) ?? [];
      list.push(u);
      missingBySet.set(u.setId, list);
    }
    const slotCount = new Map(sets.map(s => [s.id, s.slots.length]));
    let best = 0;
    let bestIds: string[] = [];
    for (const [id, list] of missingBySet) {
      const ownedCount = slotCount.get(id)! - list.length;
      if (ownedCount > best) { best = ownedCount; bestIds = [id]; }
      else if (ownedCount === best) bestIds.push(id);
    }
    let pool = unowned;
    if (best > 0) {
      const id = bestIds[Math.floor(rng() * bestIds.length)];
      pool = missingBySet.get(id)!;
    }
    const p = pool[Math.floor(rng() * pool.length)];
    return { kind: 'new', setId: p.setId, slot: p.slot };
  }
  // Ancient upgrades are locked until Set Mastery unlocks: with every piece owned there is nothing to roll.
  if (!allowAncient) return null;
  const owned: { setId: string; slot: string; ancient: boolean }[] = [];
  for (const id of completedSetIds(vault, equipped, sets)) {
    const set = sets.find(s => s.id === id)!;
    for (const slot of set.slots) {
      const worn = equipped?.get(slot) as { setId?: string; ancient?: boolean } | null | undefined;
      const piece = worn && worn.setId === id ? worn : getSetItem(vault, id, slot);
      if (piece) owned.push({ setId: id, slot, ancient: !!piece.ancient });
    }
  }
  if (owned.length === 0) return null;
  const fresh = owned.filter(o => !o.ancient);
  const pool = fresh.length > 0 ? fresh : owned;
  const p = pool[Math.floor(rng() * pool.length)];
  return { kind: 'ancient', setId: p.setId, slot: p.slot };
}

/** Make a piece Ancient everywhere it exists: the vault copy and the worn copy, if any. Keeps its smithing. */
export function makePieceAncient(
  vault: SetVault,
  equipped: Map<string, Item | null | undefined> | undefined,
  setId: string,
  slot: string
): void {
  const v = vault.sets[setId]?.[slot];
  if (v) v.ancient = true;
  const worn = equipped?.get(slot);
  if (worn && worn.setId === setId) worn.ancient = true;
  vault.lastModified = Date.now();
}
