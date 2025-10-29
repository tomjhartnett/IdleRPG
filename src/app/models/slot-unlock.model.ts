/**
 * Slot unlock configuration
 * Defines which equipment slots unlock at which player levels
 */

export interface SlotUnlock {
  slot: string;
  level: number;
  unlocked: boolean;
}

/**
 * Level requirements for each equipment slot
 * All slots now unlocked at level 1 for better gameplay flow
 */
export const SLOT_UNLOCK_LEVELS: Record<string, number> = {
  // All slots unlocked from the start
  'Main Hand': 1,
  'Off Hand': 1,
  'Head': 1,
  'Chest': 1,
  'Legs': 1,
  'Feet': 1,
  'Hands': 1,
  'Finger': 1,
  'Neck': 1,
  'Trinket': 1,
  'Shoulders': 1,
  'Back': 1,
  'Waist': 1,
  'Wrists': 1
};

/**
 * All equipment slots in the game
 */
export const ALL_SLOTS = [
  'Main Hand',
  'Off Hand',
  'Head',
  'Shoulders',
  'Back',
  'Chest',
  'Wrists',
  'Hands',
  'Waist',
  'Legs',
  'Feet',
  'Finger',
  'Neck',
  'Trinket'
];

/**
 * Check if a slot is unlocked at a given level
 */
export function isSlotUnlocked(slot: string, playerLevel: number): boolean {
  const requiredLevel = SLOT_UNLOCK_LEVELS[slot];

  // If slot not in unlock table, it's unlocked by default
  if (requiredLevel === undefined) {
    return true;
  }

  return playerLevel >= requiredLevel;
}

/**
 * Get the level required to unlock a slot
 */
export function getSlotUnlockLevel(slot: string): number {
  return SLOT_UNLOCK_LEVELS[slot] || 1;
}

/**
 * Get all unlocked slots for a given level
 */
export function getUnlockedSlots(playerLevel: number): string[] {
  return ALL_SLOTS.filter(slot => isSlotUnlocked(slot, playerLevel));
}

/**
 * Get all locked slots for a given level
 */
export function getLockedSlots(playerLevel: number): string[] {
  return ALL_SLOTS.filter(slot => !isSlotUnlocked(slot, playerLevel));
}

/**
 * Get slots that unlock at a specific level
 */
export function getSlotsUnlockingAtLevel(level: number): string[] {
  return ALL_SLOTS.filter(slot => getSlotUnlockLevel(slot) === level);
}

