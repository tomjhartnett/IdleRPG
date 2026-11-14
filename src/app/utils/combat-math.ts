/**
 * Shared combat math.
 *
 * Extracted so the live CombatManagerService and the headless simulation engine
 * resolve damage through exactly the same code. If this drifts, the simulation
 * stops predicting the real game - which is the whole point of having one.
 *
 * Pure apart from Math.random(), which the simulation seeds via withSeededRandom().
 */
import { random } from './rng';

export interface AttackProfile {
  minDmg: number;
  maxDmg: number;
  attSpd: number;
}

export interface AttackRoll {
  damage: number;
  wasCrit: boolean;
}

/**
 * Roll a single attack.
 *
 * @param attack       damage range and swing speed
 * @param critChance   percentage, 0-100
 * @param critDmgBonus additive relic bonus applied on top of the base 2x crit
 */
export function rollAttack(
  attack: AttackProfile,
  critChance: number,
  critDmgBonus: number = 0
): AttackRoll {
  let critMultiplier = 1;
  let wasCrit = false;

  if (Math.floor(random() * 100) + 1 <= critChance) {
    critMultiplier = 2 + critDmgBonus;
    wasCrit = true;
  }

  // Inclusive of both ends: min..max.
  const lo = Math.min(attack.minDmg, attack.maxDmg);
  const hi = Math.max(attack.minDmg, attack.maxDmg);
  const base = Math.floor(random() * (hi - lo + 1)) + lo;

  return {
    damage: base * critMultiplier,
    wasCrit
  };
}

/**
 * Run `fn` with Math.random() replaced by a deterministic Mulberry32 stream.
 *
 * The game reads Math.random() from several models and services. Swapping the
 * global for the duration of a run makes every one of those call sites
 * reproducible without threading an RNG parameter through the entire codebase,
 * so the simulation exercises the real code paths rather than a copy of them.
 *
 * Restores the original implementation even if `fn` throws.
 */
export function withSeededRandom<T>(seed: number, fn: () => T): T {
  const original = Math.random;
  let state = seed >>> 0;

  Math.random = () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  try {
    return fn();
  } finally {
    Math.random = original;
  }
}
