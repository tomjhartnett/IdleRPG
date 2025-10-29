/**
 * Modifier & Stacking Contract
 *
 * Single source of truth for how stat modifications stack and apply.
 * Order: Additive → Multiplicative → Post-Mod Caps → Clamps
 */

export type ModifierTag =
  | 'Bleed' | 'Burn' | 'Poison'  // DoT effects
  | 'Projectile' | 'Melee' | 'Spell'  // Damage types
  | 'Physical' | 'Magical'  // Damage categories
  | 'Critical' | 'Area'  // Special mechanics
  | 'Relic' | 'Set' | 'Skill' | 'Bestiary' | 'Passive';  // Source types

export interface Modifier {
  id: string;
  source: string;  // e.g., "Relic:r1", "Skill:heal", "Set:warrior_2pc"
  tags: ModifierTag[];
  stat: string;  // e.g., "Strength", "CritChance", "DPS"

  // Stacking types (only one should be set per modifier)
  additive?: number;  // Added flat (e.g., +10 Strength)
  additive_percent?: number;  // Added as % of base (e.g., +10% of base Strength)
  multiplicative?: number;  // Multiplied (e.g., 1.10 = +10% more)

  // Constraints
  cap?: number;  // Max value for this stat (applied after mult)
  clamp_min?: number;  // Minimum value (final clamp)
  clamp_max?: number;  // Maximum value (final clamp)

  // Conditional
  condition?: () => boolean;  // Only applies if true
}

export interface ModifierResult {
  stat: string;
  base: number;
  flat_additions: number;
  percent_additions: number;
  multipliers: number;
  capped_value: number;
  final_value: number;
  applied_modifiers: string[];  // IDs of modifiers that applied
}

/**
 * Apply modifiers to a base stat value following the stacking contract:
 * 1. Additive flat bonuses
 * 2. Additive percent bonuses (of base)
 * 3. Multiplicative bonuses (chained)
 * 4. Post-mod caps
 * 5. Final clamps
 */
export function applyModifiers(
  stat: string,
  base: number,
  modifiers: Modifier[]
): ModifierResult {
  const result: ModifierResult = {
    stat,
    base,
    flat_additions: 0,
    percent_additions: 0,
    multipliers: 1.0,
    capped_value: 0,
    final_value: 0,
    applied_modifiers: []
  };

  // Filter modifiers for this stat
  const relevant = modifiers.filter(m =>
    m.stat === stat &&
    (!m.condition || m.condition())
  );

  // Step 1: Sum all additive flat bonuses
  for (const mod of relevant) {
    if (mod.additive !== undefined) {
      result.flat_additions += mod.additive;
      result.applied_modifiers.push(mod.id);
    }
  }

  // Step 2: Sum all additive percent bonuses (of base)
  for (const mod of relevant) {
    if (mod.additive_percent !== undefined) {
      result.percent_additions += base * mod.additive_percent;
      result.applied_modifiers.push(mod.id);
    }
  }

  // Step 3: Chain all multiplicative bonuses
  for (const mod of relevant) {
    if (mod.multiplicative !== undefined) {
      result.multipliers *= mod.multiplicative;
      result.applied_modifiers.push(mod.id);
    }
  }

  // Calculate pre-cap value
  const pre_cap = (base + result.flat_additions + result.percent_additions) * result.multipliers;

  // Step 4: Apply post-mod caps (use minimum cap if multiple apply)
  let capped = pre_cap;
  for (const mod of relevant) {
    if (mod.cap !== undefined) {
      capped = Math.min(capped, mod.cap);
    }
  }
  result.capped_value = capped;

  // Step 5: Apply final clamps (use most restrictive)
  let final = capped;
  let min_clamp = -Infinity;
  let max_clamp = Infinity;

  for (const mod of relevant) {
    if (mod.clamp_min !== undefined) {
      min_clamp = Math.max(min_clamp, mod.clamp_min);
    }
    if (mod.clamp_max !== undefined) {
      max_clamp = Math.min(max_clamp, mod.clamp_max);
    }
  }

  final = Math.max(min_clamp, Math.min(max_clamp, final));
  result.final_value = final;

  return result;
}

/**
 * Query modifiers by tag(s)
 */
export function getModifiersByTag(
  modifiers: Modifier[],
  tags: ModifierTag[]
): Modifier[] {
  return modifiers.filter(m =>
    tags.some(tag => m.tags.includes(tag))
  );
}

/**
 * Query modifiers by source pattern (e.g., "Relic:" to get all relic mods)
 */
export function getModifiersBySource(
  modifiers: Modifier[],
  sourcePattern: string
): Modifier[] {
  return modifiers.filter(m => m.source.startsWith(sourcePattern));
}

/**
 * Check if modifiers would conflict (multiple caps/clamps on same stat)
 */
export function detectConflicts(modifiers: Modifier[]): string[] {
  const warnings: string[] = [];
  const statGroups = new Map<string, Modifier[]>();

  // Group by stat
  for (const mod of modifiers) {
    if (!statGroups.has(mod.stat)) {
      statGroups.set(mod.stat, []);
    }
    statGroups.get(mod.stat)!.push(mod);
  }

  // Check each stat group
  for (const [stat, mods] of statGroups) {
    const caps = mods.filter(m => m.cap !== undefined);
    if (caps.length > 1) {
      warnings.push(`Stat '${stat}' has ${caps.length} different caps: ${caps.map(m => m.id).join(', ')}`);
    }

    const clamp_mins = mods.filter(m => m.clamp_min !== undefined);
    if (clamp_mins.length > 1) {
      warnings.push(`Stat '${stat}' has ${clamp_mins.length} different min clamps: ${clamp_mins.map(m => m.id).join(', ')}`);
    }

    const clamp_maxs = mods.filter(m => m.clamp_max !== undefined);
    if (clamp_maxs.length > 1) {
      warnings.push(`Stat '${stat}' has ${clamp_maxs.length} different max clamps: ${clamp_maxs.map(m => m.id).join(', ')}`);
    }
  }

  return warnings;
}

