/**
 * Tag-Based Modifier System
 *
 * Enables relics and sets to interact through shared tags
 * Provides deterministic stacking order for conflicting buffs
 */

export interface TaggedModifier {
  source: 'relic' | 'set' | 'skill' | 'item';
  sourceId: string;           // ID of the source (relic/set/skill name)
  type: 'damage' | 'stat' | 'effect';
  tags: string[];             // Tags this modifier applies to (e.g., ['Physical', 'AOE'])
  value: number;
  isPercentage: boolean;
  description: string;
  priority: number;           // Higher = applies first (for order-dependent effects)
}

export interface ModifierStack {
  tag: string;
  modifiers: TaggedModifier[];
  totalFlat: number;
  totalPercent: number;
}

/**
 * Stacking priority order (higher number = applied first)
 */
export const MODIFIER_PRIORITY = {
  // Base stats apply first
  'base_stat': 1000,

  // Item bonuses
  'item': 500,

  // Set bonuses (lower pieces first)
  'set_2pc': 400,
  'set_4pc': 300,
  'set_6pc': 200,

  // Relic bonuses
  'relic': 100,

  // Skill effects (apply last, most dynamic)
  'skill': 50
};

/**
 * Collect all modifiers from various sources
 */
export function collectModifiers(
  relicModifiers: TaggedModifier[],
  setModifiers: TaggedModifier[],
  skillModifiers: TaggedModifier[] = []
): TaggedModifier[] {
  return [...relicModifiers, ...setModifiers, ...skillModifiers];
}

/**
 * Group modifiers by tag
 */
export function groupModifiersByTag(modifiers: TaggedModifier[]): Map<string, ModifierStack> {
  const stacks = new Map<string, ModifierStack>();

  // Sort by priority (higher first)
  const sorted = [...modifiers].sort((a, b) => b.priority - a.priority);

  for (const modifier of sorted) {
    for (const tag of modifier.tags) {
      if (!stacks.has(tag)) {
        stacks.set(tag, {
          tag,
          modifiers: [],
          totalFlat: 0,
          totalPercent: 0
        });
      }

      const stack = stacks.get(tag)!;
      stack.modifiers.push(modifier);

      if (modifier.isPercentage) {
        stack.totalPercent += modifier.value;
      } else {
        stack.totalFlat += modifier.value;
      }
    }
  }

  return stacks;
}

/**
 * Calculate final value with all modifiers applied
 */
export function applyModifiers(
  baseValue: number,
  modifierStack: ModifierStack
): number {
  // Apply flat bonuses first
  let result = baseValue + modifierStack.totalFlat;

  // Then apply percentage bonuses multiplicatively
  result *= (1 + modifierStack.totalPercent / 100);

  return result;
}

/**
 * Get all modifiers that apply to a specific tag
 */
export function getModifiersForTag(
  allModifiers: TaggedModifier[],
  tag: string
): TaggedModifier[] {
  return allModifiers.filter(mod => mod.tags.includes(tag));
}

/**
 * Check for conflicting modifiers (same type, same tags)
 */
export function findConflicts(modifiers: TaggedModifier[]): {
  modifier1: TaggedModifier;
  modifier2: TaggedModifier;
  conflict: string;
}[] {
  const conflicts: {
    modifier1: TaggedModifier;
    modifier2: TaggedModifier;
    conflict: string;
  }[] = [];

  for (let i = 0; i < modifiers.length; i++) {
    for (let j = i + 1; j < modifiers.length; j++) {
      const mod1 = modifiers[i];
      const mod2 = modifiers[j];

      // Check if they have overlapping tags and same type
      const sharedTags = mod1.tags.filter(tag => mod2.tags.includes(tag));

      if (sharedTags.length > 0 && mod1.type === mod2.type) {
        // This isn't necessarily bad - they just stack
        // But we report it for awareness
        conflicts.push({
          modifier1: mod1,
          modifier2: mod2,
          conflict: `Both affect ${sharedTags.join(', ')} ${mod1.type}`
        });
      }
    }
  }

  return conflicts;
}

/**
 * Calculate total bonus for a specific tag and type
 */
export function calculateTagBonus(
  modifiers: TaggedModifier[],
  tag: string,
  type: 'damage' | 'stat' | 'effect'
): { flat: number; percent: number } {
  const relevant = modifiers.filter(m =>
    m.tags.includes(tag) && m.type === type
  );

  let flat = 0;
  let percent = 0;

  for (const mod of relevant) {
    if (mod.isPercentage) {
      percent += mod.value;
    } else {
      flat += mod.value;
    }
  }

  return { flat, percent };
}

/**
 * Create a snapshot of all active modifiers for debugging/testing
 */
export function createModifierSnapshot(
  allModifiers: TaggedModifier[]
): {
  totalModifiers: number;
  bySource: Record<string, number>;
  byTag: Record<string, { flat: number; percent: number }>;
  byType: Record<string, number>;
} {
  const bySource: Record<string, number> = {};
  const byTag: Record<string, { flat: number; percent: number }> = {};
  const byType: Record<string, number> = {};

  for (const mod of allModifiers) {
    // Count by source
    bySource[mod.source] = (bySource[mod.source] || 0) + 1;

    // Count by type
    byType[mod.type] = (byType[mod.type] || 0) + 1;

    // Sum by tag
    for (const tag of mod.tags) {
      if (!byTag[tag]) {
        byTag[tag] = { flat: 0, percent: 0 };
      }

      if (mod.isPercentage) {
        byTag[tag].percent += mod.value;
      } else {
        byTag[tag].flat += mod.value;
      }
    }
  }

  return {
    totalModifiers: allModifiers.length,
    bySource,
    byTag,
    byType
  };
}

/**
 * Validate modifier stacking rules
 */
export function validateModifierStack(modifiers: TaggedModifier[]): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check for excessive stacking
  const stacks = groupModifiersByTag(modifiers);

  stacks.forEach((stack, tag) => {
    // Warn if percentage bonus exceeds 500%
    if (stack.totalPercent > 500) {
      warnings.push(`Tag "${tag}" has ${stack.totalPercent.toFixed(1)}% bonus (>500%)`);
    }

    // Error if percentage bonus exceeds 1000%
    if (stack.totalPercent > 1000) {
      errors.push(`Tag "${tag}" has ${stack.totalPercent.toFixed(1)}% bonus (>1000%, likely bug)`);
    }
  });

  // Check for invalid priorities
  for (const mod of modifiers) {
    if (mod.priority < 0 || mod.priority > 10000) {
      errors.push(`Modifier ${mod.sourceId} has invalid priority ${mod.priority}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Get recommended modifier priority based on source
 */
export function getRecommendedPriority(
  source: 'relic' | 'set' | 'skill' | 'item',
  setPieces?: number
): number {
  switch (source) {
    case 'item':
      return MODIFIER_PRIORITY.item;
    case 'relic':
      return MODIFIER_PRIORITY.relic;
    case 'skill':
      return MODIFIER_PRIORITY.skill;
    case 'set':
      if (setPieces === 2) return MODIFIER_PRIORITY.set_2pc;
      if (setPieces === 4) return MODIFIER_PRIORITY.set_4pc;
      if (setPieces === 6) return MODIFIER_PRIORITY.set_6pc;
      return MODIFIER_PRIORITY.set_2pc; // Default
    default:
      return 100;
  }
}

