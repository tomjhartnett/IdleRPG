/**
 * Loadout System
 *
 * Allows players to save and swap between different gear/skill/relic configurations
 * - 3 loadout slots
 * - Deep copy to prevent reference issues
 * - Migration friendly (version-safe)
 */

import { Item } from './item.model';
import { Skill } from './skill.model';

export interface LoadoutData {
  id: number;
  name: string;
  gear: Map<string, Item | null>;
  skills: Skill[];
  equippedRelicId: string | null;
  lastModified: number;
}

export interface SerializedLoadout {
  id: number;
  name: string;
  gear: { slot: string; item: any | null }[];
  skills: { name: string; level: number }[];
  equippedRelicId: string | null;
  lastModified: number;
}

/**
 * Maximum number of loadout slots
 */
export const MAX_LOADOUTS = 3;

/**
 * Default loadout names
 */
export const DEFAULT_LOADOUT_NAMES = [
  'Loadout 1',
  'Loadout 2',
  'Loadout 3'
];

/**
 * Create an empty loadout
 */
export function createEmptyLoadout(id: number): LoadoutData {
  return {
    id,
    name: DEFAULT_LOADOUT_NAMES[id] || `Loadout ${id + 1}`,
    gear: new Map(),
    skills: [],
    equippedRelicId: null,
    lastModified: Date.now()
  };
}

/**
 * Deep copy an item (prevent reference issues)
 */
export function deepCopyItem(item: Item): Item {
  // Create a deep copy by serializing and deserializing
  const serialized = JSON.stringify(item);
  const copy = JSON.parse(serialized);

  // Restore the prototype chain (Item methods)
  Object.setPrototypeOf(copy, Object.getPrototypeOf(item));

  return copy;
}

/**
 * Deep copy a skill
 */
export function deepCopySkill(skill: Skill): Skill {
  const copy = new Skill(
    skill.name,
    skill.image,
    5, // maxLevel (not used, just pass default)
    (skill.tooltipLines && skill.tooltipLines.length > 0) ? skill.tooltipLines[0] : '',
    skill.isEnabled
  );
  copy.level = skill.level;
  return copy;
}

/**
 * Create loadout from current player state
 */
export function captureLoadout(
  id: number,
  currentGear: Map<string, Item>,
  currentSkills: Skill[],
  currentRelicId: string | null,
  customName?: string
): LoadoutData {
  const gear = new Map<string, Item | null>();

  // Deep copy all gear
  currentGear.forEach((item, slot) => {
    gear.set(slot, item ? deepCopyItem(item) : null);
  });

  // Deep copy skills
  const skills = currentSkills.map(skill => deepCopySkill(skill));

  return {
    id,
    name: customName || DEFAULT_LOADOUT_NAMES[id] || `Loadout ${id + 1}`,
    gear,
    skills,
    equippedRelicId: currentRelicId,
    lastModified: Date.now()
  };
}

/**
 * Apply a loadout to player state
 */
export function applyLoadout(
  loadout: LoadoutData,
  playerGear: Map<string, Item>,
  playerSkills: Skill[],
  equipRelicCallback: (relicId: string | null) => void
): void {
  // Clear current gear
  playerGear.clear();

  // Apply loadout gear (deep copy to prevent modification)
  loadout.gear.forEach((item, slot) => {
    if (item) {
      playerGear.set(slot, deepCopyItem(item));
    }
  });

  // Apply skills
  for (let i = 0; i < playerSkills.length && i < loadout.skills.length; i++) {
    playerSkills[i].level = loadout.skills[i].level;
  }

  // Apply relic
  equipRelicCallback(loadout.equippedRelicId);
}

/**
 * Serialize loadout for storage
 */
export function serializeLoadout(loadout: LoadoutData): SerializedLoadout {
  const gearArray: { slot: string; item: any | null }[] = [];

  loadout.gear.forEach((item, slot) => {
    gearArray.push({
      slot,
      item: item ? JSON.parse(JSON.stringify(item)) : null
    });
  });

  return {
    id: loadout.id,
    name: loadout.name,
    gear: gearArray,
    skills: loadout.skills.map(s => ({
      name: s.name,
      level: s.level
    })),
    equippedRelicId: loadout.equippedRelicId,
    lastModified: loadout.lastModified
  };
}

/**
 * Deserialize loadout from storage
 */
export function deserializeLoadout(data: SerializedLoadout): LoadoutData {
  const gear = new Map<string, Item | null>();

  data.gear.forEach(({ slot, item }) => {
    if (item) {
      // Restore prototype chain
      Object.setPrototypeOf(item, Item.prototype);
      gear.set(slot, item);
    } else {
      gear.set(slot, null);
    }
  });

  // Reconstruct skills with proper levels
  const skills = data.skills.map(s => {
    const skill = new Skill(s.name, '', 5, '', false);
    skill.level = s.level; // Restore the level
    return skill;
  });

  return {
    id: data.id,
    name: data.name,
    gear,
    skills,
    equippedRelicId: data.equippedRelicId,
    lastModified: data.lastModified
  };
}

/**
 * Validate loadout data
 */
export function validateLoadout(loadout: LoadoutData): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Check ID
  if (loadout.id < 0 || loadout.id >= MAX_LOADOUTS) {
    errors.push(`Invalid loadout ID: ${loadout.id}`);
  }

  // Check name
  if (!loadout.name || loadout.name.length === 0) {
    errors.push('Loadout name is empty');
  }

  if (loadout.name.length > 50) {
    errors.push('Loadout name too long (max 50 characters)');
  }

  // Check gear map
  if (!(loadout.gear instanceof Map)) {
    errors.push('Gear is not a Map');
  }

  // Check skills array
  if (!Array.isArray(loadout.skills)) {
    errors.push('Skills is not an array');
  }

  // Check timestamp
  if (loadout.lastModified < 0 || loadout.lastModified > Date.now() + 1000) {
    errors.push('Invalid timestamp');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Rename a loadout
 */
export function renameLoadout(loadout: LoadoutData, newName: string): void {
  if (newName.length > 50) {
    throw new Error('Name too long (max 50 characters)');
  }

  if (newName.length === 0) {
    throw new Error('Name cannot be empty');
  }

  loadout.name = newName;
  loadout.lastModified = Date.now();
}

/**
 * Check if loadout is empty
 */
export function isLoadoutEmpty(loadout: LoadoutData): boolean {
  // Check if any gear slot has an item
  let hasGear = false;
  loadout.gear.forEach(item => {
    if (item) hasGear = true;
  });

  return !hasGear;
}

/**
 * Get loadout summary (for UI display)
 */
export function getLoadoutSummary(loadout: LoadoutData): {
  name: string;
  gearCount: number;
  totalSkillLevels: number;
  hasRelic: boolean;
  isEmpty: boolean;
  lastModified: Date;
} {
  let gearCount = 0;
  loadout.gear.forEach(item => {
    if (item) gearCount++;
  });

  const totalSkillLevels = loadout.skills.reduce((sum, s) => sum + s.level, 0);

  return {
    name: loadout.name,
    gearCount,
    totalSkillLevels,
    hasRelic: !!loadout.equippedRelicId,
    isEmpty: isLoadoutEmpty(loadout),
    lastModified: new Date(loadout.lastModified)
  };
}

/**
 * Compare two loadouts for equality
 */
export function loadoutsEqual(a: LoadoutData, b: LoadoutData): boolean {
  // Compare gear count first (fast check)
  if (a.gear.size !== b.gear.size) return false;

  // Compare each gear slot
  let gearMatch = true;
  a.gear.forEach((item, slot) => {
    const otherItem = b.gear.get(slot);
    if (!item && !otherItem) return; // Both null
    if (!item || !otherItem) {
      gearMatch = false;
      return;
    }
    // Simple comparison - could be more detailed
    if (item.name !== otherItem.name || item.level !== otherItem.level) {
      gearMatch = false;
    }
  });

  if (!gearMatch) return false;

  // Compare skills
  if (a.skills.length !== b.skills.length) return false;
  for (let i = 0; i < a.skills.length; i++) {
    if (a.skills[i].name !== b.skills[i].name ||
        a.skills[i].level !== b.skills[i].level) {
      return false;
    }
  }

  // Compare relic
  if (a.equippedRelicId !== b.equippedRelicId) return false;

  return true;
}

/**
 * Migration helper: Update loadout format from v1 to v2
 */
export function migrateLoadoutV1toV2(oldData: any): SerializedLoadout {
  // Handle old format that might not have all fields
  return {
    id: oldData.id ?? 0,
    name: oldData.name ?? 'Loadout 1',
    gear: oldData.gear ?? [],
    skills: oldData.skills ?? [],
    equippedRelicId: oldData.equippedRelicId ?? null,
    lastModified: oldData.lastModified ?? Date.now()
  };
}

