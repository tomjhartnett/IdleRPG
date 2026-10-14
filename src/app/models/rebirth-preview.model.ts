/**
 * Data shown before a Reforge and Rebirth.
 *
 * The loop's core problem was legibility: "Upgrade Weapon?" reset the character to level 1
 * with no indication that anything improved. This model assembles the full before/after
 * picture so the player can see what they gain, what they keep, and what they lose in one
 * place before committing.
 */

export interface RebirthPreview {
  /** Weapon before and after, e.g. "Legendary" -> "Mythic", or "Mythic +2" -> "Mythic +3". */
  currentWeaponTier: string;
  nextWeaponTier: string;
  /** Weapon item level now, and after the reforge (it is re-rolled at the current player level). */
  currentWeaponLevel?: number;
  nextWeaponLevel?: number;
  /** Smithing level, kept through the reforge. */
  weaponReinforce?: number;

  /** Damage per second the run starts at now, versus after the reforge. */
  currentStartingDps: number;
  projectedStartingDps: number;

  /** Level the next run begins at, including relic (Phoenix Feather) bonuses. */
  projectedStartingLevel: number;
  /** How many of those levels come from relics rather than the base 1. */
  bonusStartingLevels: number;

  /** Best level reached so far, the target the next run is trying to beat. */
  previousPeakLevel: number;
  /** Seconds the last run took, or null on a first rebirth. */
  previousRunSeconds: number | null;
  /**
   * Rough seconds to get back to previousPeakLevel, scaled by the DPS improvement.
   * Null when there is no prior run to extrapolate from.
   */
  estimatedRecoverySeconds: number | null;

  /** Things that survive the rebirth. */
  retained: string[];
  /** Things that do not. */
  lost: string[];

  /**
   * Whether the reforge is currently allowed.
   *
   * The panel opens either way - a locked reforge still needs to explain itself rather
   * than presenting a dead button with no reason.
   */
  unlocked: boolean;
  /** Player level required to reforge. */
  requiredLevel: number;
  /** Levels still to go. 0 when unlocked. */
  levelsRemaining: number;
}

/**
 * Estimate how long the next run needs to reach the previous peak.
 *
 * Deliberately crude: recovery time scales inversely with the starting DPS ratio. This is
 * an order-of-magnitude hint to make the trade legible, not a simulation. It is clamped so
 * a huge DPS jump cannot promise an implausibly instant recovery.
 */
export function estimateRecoverySeconds(
  previousRunSeconds: number | null,
  currentDps: number,
  projectedDps: number
): number | null {
  if (previousRunSeconds === null || previousRunSeconds <= 0) return null;
  if (currentDps <= 0 || projectedDps <= 0) return null;

  const speedup = projectedDps / currentDps;
  if (!isFinite(speedup) || speedup <= 0) return null;

  // Clearing faster than the DPS ratio isn't possible, and diminishing returns mean the
  // real gain is usually less. Cap the promised speedup at 4x.
  const effectiveSpeedup = Math.min(speedup, 4);

  return Math.round(previousRunSeconds / effectiveSpeedup);
}

/** Format seconds as a compact human duration, e.g. "2m 05s". */
export function formatDuration(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds < 60) return `${Math.round(seconds)}s`;

  const minutes = Math.floor(seconds / 60);
  const remainder = Math.round(seconds % 60);
  return `${minutes}m ${remainder.toString().padStart(2, '0')}s`;
}
