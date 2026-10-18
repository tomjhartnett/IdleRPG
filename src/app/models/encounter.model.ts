/**
 * Encounter tiers, danger estimation, and risk policy.
 *
 * Difficulty is a distribution, not a global dial. Most encounters should be safe so the
 * idle loop stays comfortable; danger comes from the generator occasionally rolling a
 * genuinely threatening combination. That keeps defensive stats meaningful without making
 * ordinary combat lethal.
 *
 * The player controls exposure through a risk policy rather than a combat button, which
 * suits an idle game: it is a management decision made once, not a reaction.
 */

import {
  AffixId,
  ALL_AFFIX_IDS,
  affixDangerWeight,
  affixLootBonus
} from './monster-affix.model';

export type EncounterTier = 'Weak' | 'Standard' | 'Strong' | 'Elite' | 'Nemesis';

export interface EncounterTierDef {
  tier: EncounterTier;
  /** Multiplier on monster HP and damage. */
  powerMultiplier: number;
  /** Multiplier on monster HP (equals powerMultiplier). */
  hpMultiplier: number;
  /** Multiplier on monster damage. */
  damageMultiplier: number;
  /** Multiplier on loot quality. */
  lootMultiplier: number;
  /** How many combat affixes this tier rolls. */
  affixCount: number;
  /** Share of encounters at this tier under the Balanced policy. */
  baseWeight: number;
  description: string;
}

export const ENCOUNTER_TIERS: Record<EncounterTier, EncounterTierDef> = {
  Weak: {
    tier: 'Weak',
    powerMultiplier: 0.75,
    hpMultiplier: 0.75,
    damageMultiplier: 0.85,
    lootMultiplier: 0.7,
    affixCount: 0,
    baseWeight: 30,
    description: 'Almost always a win.'
  },
  Standard: {
    tier: 'Standard',
    powerMultiplier: 1.0,
    hpMultiplier: 1.0,
    damageMultiplier: 1.0,
    lootMultiplier: 1.0,
    affixCount: 0,
    baseWeight: 45,
    description: 'Usually a win.'
  },
  Strong: {
    tier: 'Strong',
    powerMultiplier: 1.4,
    hpMultiplier: 1.4,
    damageMultiplier: 1.15,
    lootMultiplier: 1.4,
    affixCount: 1,
    baseWeight: 17,
    description: 'Meaningful risk.'
  },
  Elite: {
    tier: 'Elite',
    powerMultiplier: 1.9,
    hpMultiplier: 1.9,
    damageMultiplier: 1.3,
    lootMultiplier: 2.0,
    affixCount: 2,
    baseWeight: 6,
    description: 'Often dangerous.'
  },
  Nemesis: {
    tier: 'Nemesis',
    powerMultiplier: 2.6,
    hpMultiplier: 2.6,
    damageMultiplier: 1.5,
    lootMultiplier: 3.0,
    affixCount: 3,
    baseWeight: 2,
    description: 'Likely a loss without a strong build.'
  }
};

export const TIER_ORDER: EncounterTier[] =
  ['Weak', 'Standard', 'Strong', 'Elite', 'Nemesis'];

/* ------------------------------------------------------------------ risk policy */

export type RiskPolicy = 'Safe' | 'Balanced' | 'Aggressive' | 'Reckless';

export interface RiskPolicyDef {
  policy: RiskPolicy;
  description: string;
  /** Per-tier weight multipliers applied on top of baseWeight. */
  tierBias: Record<EncounterTier, number>;
  /** Loot multiplier applied on top of the tier and affix multiplier (Q-14). */
  lootMultiplier: number;
  /** Encounters estimated at or above this danger are rerolled. */
  avoidAtOrAbove: Danger | null;
}

export const RISK_POLICIES: Record<RiskPolicy, RiskPolicyDef> = {
  Safe: {
    policy: 'Safe',
    description: 'Avoid encounters that look dangerous.',
    tierBias: { Weak: 2.0, Standard: 1.5, Strong: 0.4, Elite: 0.1, Nemesis: 0 },
    lootMultiplier: 1.0,
    avoidAtOrAbove: 'Dangerous'
  },
  Balanced: {
    policy: 'Balanced',
    description: 'Fight most encounters.',
    tierBias: { Weak: 1, Standard: 1, Strong: 1, Elite: 1, Nemesis: 1 },
    lootMultiplier: 1.0,
    avoidAtOrAbove: null
  },
  Aggressive: {
    policy: 'Aggressive',
    description: 'Accept high-risk encounters for better loot.',
    tierBias: { Weak: 0.4, Standard: 0.8, Strong: 1.8, Elite: 2.2, Nemesis: 1.5 },
    lootMultiplier: 1.2,
    avoidAtOrAbove: null
  },
  Reckless: {
    policy: 'Reckless',
    description: 'Seek out the hardest encounters available.',
    tierBias: { Weak: 0.1, Standard: 0.3, Strong: 1.5, Elite: 3.0, Nemesis: 4.0 },
    lootMultiplier: 1.2,
    avoidAtOrAbove: null
  }
};

/* ---------------------------------------------------------------- danger rating */

/**
 * Deliberately coarse. An exact win probability would turn encounter choice into
 * arithmetic; three buckets convey the decision while leaving healthy uncertainty.
 */
export type Danger = 'Favored' | 'Even' | 'Dangerous';

export const DANGER_ORDER: Danger[] = ['Favored', 'Even', 'Dangerous'];

export interface EncounterPlan {
  tier: EncounterTier;
  affixes: AffixId[];
  /** Monster HP/damage multiplier from the tier. */
  powerMultiplier: number;
  /** Monster HP multiplier from the tier. */
  hpMultiplier: number;
  /** Monster damage multiplier from the tier. */
  damageMultiplier: number;
  /** Combined loot quality multiplier from tier and affixes. */
  lootMultiplier: number;
  danger: Danger;
  /** Rough win probability used for danger and expected-value maths. */
  estimatedWinChance: number;
}

/**
 * Estimate how a fight will go.
 *
 * Compares how long each side needs to kill the other. A ratio well above 1 means the
 * player wins comfortably. Intentionally ignores affix specifics beyond their danger
 * weight - the player is meant to learn those from experience and the Bestiary.
 */
export function estimateWinChance(
  playerDps: number,
  playerEhp: number,
  monsterHp: number,
  monsterDps: number,
  affixes: AffixId[] = []
): number {
  if (playerDps <= 0) return 0;
  if (monsterDps <= 0) return 1;

  const secondsToKill = monsterHp / playerDps;
  const secondsToDie = playerEhp / monsterDps;

  // Affixes make a fight harder than the raw numbers suggest.
  const affixPenalty = 1 + affixDangerWeight(affixes) * 0.18;
  const ratio = secondsToDie / (secondsToKill * affixPenalty);

  if (!isFinite(ratio) || ratio <= 0) return ratio > 0 ? 1 : 0;

  // Curve on the ratio itself rather than a plain sigmoid of (ratio - 1). A sigmoid
  // bottoms out around 10% no matter how outmatched the player is, which would rate a
  // hopeless fight as a one-in-ten chance. This form sends a ratio near zero to a
  // probability near zero, keeps 1.0 as a coin flip, and saturates for a big advantage.
  //
  // Clamped first: an extreme mismatch overflows Math.pow to Infinity, and
  // Infinity / (1 + Infinity) is NaN.
  const clamped = Math.min(ratio, 1e6);
  const curved = Math.pow(clamped, 2.2);

  if (!isFinite(curved)) return 1;

  return Math.max(0, Math.min(1, curved / (1 + curved)));
}

export function dangerFromWinChance(winChance: number): Danger {
  if (winChance >= 0.85) return 'Favored';
  if (winChance >= 0.5) return 'Even';
  return 'Dangerous';
}

/* ------------------------------------------------------------ expected value */

/**
 * Loot per second for an encounter, the number balance should be built around.
 *
 * If the hardest encounter always maximised this, one risk policy would be strictly
 * optimal and the choice would be fake. Losses cost the fight time plus a recovery
 * delay and yield nothing, which is what keeps safer tiers competitive.
 */
export function expectedLootRate(
  winChance: number,
  lootMultiplier: number,
  fightSeconds: number,
  recoverySeconds: number
): number {
  const expectedTime = fightSeconds + (1 - winChance) * recoverySeconds;
  if (expectedTime <= 0) return 0;
  return (winChance * lootMultiplier) / expectedTime;
}

/* ----------------------------------------------------------- encounter rolling */

/** Weighted pick from tier weights. `random` must return [0, 1). */
export function rollTier(
  policy: RiskPolicy,
  random: () => number,
  allowedTiers: EncounterTier[] = TIER_ORDER
): EncounterTier {
  const bias = RISK_POLICIES[policy].tierBias;

  const weights = allowedTiers.map(tier =>
    Math.max(0, ENCOUNTER_TIERS[tier].baseWeight * bias[tier])
  );
  const total = weights.reduce((sum, w) => sum + w, 0);

  if (total <= 0) return 'Standard';

  let roll = random() * total;
  for (let i = 0; i < allowedTiers.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return allowedTiers[i];
  }
  return allowedTiers[allowedTiers.length - 1];
}

/** Pick `count` distinct affixes. */
export function rollAffixes(count: number, random: () => number): AffixId[] {
  if (count <= 0) return [];

  const pool = [...ALL_AFFIX_IDS];
  const picked: AffixId[] = [];

  for (let i = 0; i < count && pool.length > 0; i++) {
    const index = Math.floor(random() * pool.length);
    picked.push(pool.splice(index, 1)[0]);
  }

  return picked;
}

/**
 * Build a full encounter plan, honouring the player's risk policy.
 *
 * A Safe policy rerolls encounters it estimates as too dangerous, but only a bounded
 * number of times: without that cap, a weak player under Safe would spin forever looking
 * for a fight that does not exist.
 */
export function planEncounter(
  policy: RiskPolicy,
  random: () => number,
  stats: {
    playerDps: number;
    playerEhp: number;
    baseMonsterHp: number;
    baseMonsterDps: number;
  },
  maxRerolls = 4
): EncounterPlan {
  const avoid = RISK_POLICIES[policy].avoidAtOrAbove;
  let plan = rollPlan(policy, random, stats);

  if (avoid) {
    const threshold = DANGER_ORDER.indexOf(avoid);
    let attempts = 0;
    while (DANGER_ORDER.indexOf(plan.danger) >= threshold && attempts < maxRerolls) {
      plan = rollPlan(policy, random, stats);
      attempts++;
    }
  }

  return plan;
}

function rollPlan(
  policy: RiskPolicy,
  random: () => number,
  stats: {
    playerDps: number;
    playerEhp: number;
    baseMonsterHp: number;
    baseMonsterDps: number;
  }
): EncounterPlan {
  const tier = rollTier(policy, random);
  const def = ENCOUNTER_TIERS[tier];
  const affixes = rollAffixes(def.affixCount, random);

  return buildPlan(tier, affixes, stats, policy);
}

/**
 * Build a plan for a chosen tier and affixes. Tiers scale monster HP and damage
 * separately, and the danger estimate uses both.
 */
export function buildPlan(
  tier: EncounterTier,
  affixes: AffixId[],
  stats: { playerDps: number; playerEhp: number; baseMonsterHp: number; baseMonsterDps: number },
  policy: RiskPolicy = 'Balanced'
): EncounterPlan {
  const def = ENCOUNTER_TIERS[tier];
  const estimatedWinChance = estimateWinChance(
    stats.playerDps,
    stats.playerEhp,
    stats.baseMonsterHp * def.hpMultiplier,
    stats.baseMonsterDps * def.damageMultiplier,
    affixes
  );

  return {
    tier,
    affixes,
    powerMultiplier: def.hpMultiplier,
    hpMultiplier: def.hpMultiplier,
    damageMultiplier: def.damageMultiplier,
    lootMultiplier: (def.lootMultiplier + affixLootBonus(affixes)) * RISK_POLICIES[policy].lootMultiplier,
    danger: dangerFromWinChance(estimatedWinChance),
    estimatedWinChance
  };
}

/**
 * After repeated deaths, cap the tiers a player can be thrown into.
 *
 * Prevents the worst failure mode: a player whose build cannot beat the current danger
 * band getting stuck fighting the same unwinnable encounter forever.
 */
export function allowedTiersAfterDeaths(consecutiveDeaths: number): EncounterTier[] {
  if (consecutiveDeaths >= 5) return ['Weak'];
  if (consecutiveDeaths >= 3) return ['Weak', 'Standard'];
  if (consecutiveDeaths >= 2) return ['Weak', 'Standard', 'Strong'];
  return TIER_ORDER;
}
