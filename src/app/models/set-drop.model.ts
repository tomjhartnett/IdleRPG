/**
 * Set Item Drop System
 *
 * Handles guaranteed set item drops from bosses with level gating
 * Players get one set item per 50-level tier (50, 100, 150, etc.)
 * This gives 1-2 set items per 100 levels
 */

import { ITEM_SETS, ItemSet } from './item-set.model';
import { random } from '../utils/rng';

export interface SetDropInfo {
  canDrop: boolean;
  requiredLevel: number;
  setToDrop?: ItemSet;
  reason?: string;
}

/**
 * Calculate maximum set items player should have at their level
 * Max items = floor(level / 50)
 * e.g., Level 100 → 2 items max (50, 100)
 *       Level 150 → 3 items max (50, 100, 150)
 */
export function getMaxSetItemsForLevel(playerLevel: number): number {
  return Math.floor(playerLevel / 50);
}

/**
 * Check if player can receive a set item drop
 * Player gets a set item if they have fewer than floor(level/50) items
 */
export function canDropSetItem(
  playerLevel: number,
  setItemsOwned: number,
  totalSetSlots: number = 6
): SetDropInfo {
  const maxItemsForLevel = getMaxSetItemsForLevel(playerLevel);

  // Player already has enough set items for their level
  if (setItemsOwned >= maxItemsForLevel) {
    return {
      canDrop: false,
      requiredLevel: (setItemsOwned + 1) * 50,
      reason: `Already have ${setItemsOwned}/${maxItemsForLevel} set items for level ${playerLevel}`
    };
  }

  // Check if player has all possible slots filled
  if (setItemsOwned >= totalSetSlots) {
    return {
      canDrop: false,
      requiredLevel: 0,
      reason: 'All set slots filled'
    };
  }

  return {
    canDrop: true,
    requiredLevel: playerLevel
  };
}

/**
 * Get a random set appropriate for player level and class
 */
export function getSetForDrop(
  playerLevel: number,
  playerClass?: string,
  ownedSetIds: string[] = []
): ItemSet | null {
  // Get available sets for player level
  let availableSets = ITEM_SETS.filter(set => {
    // Level 10+ for Epic sets
    if (set.tier === 'Epic' && playerLevel < 10) return false;

    // Level 25+ for Legendary sets
    if (set.tier === 'Legendary' && playerLevel < 25) return false;

    // Level 50+ for Mythic sets
    if (set.tier === 'Mythic' && playerLevel < 50) return false;

    return true;
  });

  if (availableSets.length === 0) return null;

  // Prefer sets player doesn't own yet
  const unownedSets = availableSets.filter(set => !ownedSetIds.includes(set.id));
  if (unownedSets.length > 0) {
    availableSets = unownedSets;
  }

  // Filter by class if specified (but always include Universal set)
  if (playerClass) {
    const classSets = availableSets.filter(set => {
      const name = set.name.toLowerCase();
      const isUniversal = set.id === 'eternal_wanderer';
      const isWarrior = playerClass === 'warrior' && (name.includes('berserker') || name.includes('guardian'));
      const isRogue = playerClass === 'rogue' && (name.includes('shadow') || name.includes('assassin'));
      const isMage = playerClass === 'mage' && (name.includes('arcane') || name.includes('elementalist'));

      return isUniversal || isWarrior || isRogue || isMage;
    });

    if (classSets.length > 0) {
      availableSets = classSets;
    }
  }

  // Random selection
  return availableSets[Math.floor(random() * availableSets.length)];
}

/**
 * Get a random slot from a set that player doesn't own yet
 */
export function getSlotForSetDrop(
  set: ItemSet,
  ownedSlots: string[]
): string {
  // Prefer slots player doesn't have
  const unownedSlots = set.slots.filter(slot => !ownedSlots.includes(slot));

  if (unownedSlots.length > 0) {
    return unownedSlots[Math.floor(random() * unownedSlots.length)];
  }

  // If all owned, pick random slot (upgrade opportunity)
  return set.slots[Math.floor(random() * set.slots.length)];
}

/**
 * Count how many set items player owns across all slots
 */
export function countSetItems(equippedItems: Map<string, { setId?: string }>): number {
  let count = 0;
  equippedItems.forEach(item => {
    if (item.setId) count++;
  });
  return count;
}

/**
 * Get list of owned set IDs
 */
export function getOwnedSetIds(equippedItems: Map<string, { setId?: string }>): string[] {
  const setIds = new Set<string>();
  equippedItems.forEach(item => {
    if (item.setId) setIds.add(item.setId);
  });
  return Array.from(setIds);
}

/**
 * Get list of owned set slots for a specific set
 */
export function getOwnedSlotsForSet(
  equippedItems: Map<string, { setId?: string; slot: string }>,
  setId: string
): string[] {
  const slots: string[] = [];
  equippedItems.forEach(item => {
    if (item.setId === setId) {
      slots.push(item.slot);
    }
  });
  return slots;
}

