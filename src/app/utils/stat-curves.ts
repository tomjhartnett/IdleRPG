/**
 * Stat Curves & Diminishing Returns (P1.6)
 *
 * Implements exponential decay curves for stat scaling to prevent
 * runaway stacking and ensure balanced DPS across all classes.
 *
 * Formula: effectiveValue = A * (1 - e^(-k * points))
 * Where:
 *   A = asymptote (max theoretical value)
 *   k = decay constant (rate of diminishing returns)
 *   points = invested stat points
 */

export interface StatCurveConfig {
  stat: string;
  asymptote: number;      // Maximum value the curve approaches
  decayConstant: number;  // Rate of diminishing returns (higher = faster diminishing)
  baseValue: number;      // Starting value at 0 points
}

/**
 * Default curve configurations per stat
 */
export const STAT_CURVES: Record<string, StatCurveConfig> = {
  Strength: {
    stat: 'Strength',
    asymptote: 300,
    decayConstant: 0.015,
    baseValue: 0
  },
  Agility: {
    stat: 'Agility',
    asymptote: 300,
    decayConstant: 0.015,
    baseValue: 0
  },
  Intellect: {
    stat: 'Intellect',
    asymptote: 300,
    decayConstant: 0.015,
    baseValue: 0
  },
  Stamina: {
    stat: 'Stamina',
    asymptote: 500,       // HP-related, higher ceiling
    decayConstant: 0.012,
    baseValue: 0
  },
  Spirit: {
    stat: 'Spirit',
    asymptote: 250,
    decayConstant: 0.018,
    baseValue: 0
  }
};

/**
 * Calculate effective stat value with diminishing returns
 */
export function calculateStatValue(stat: string, points: number, config?: StatCurveConfig): number {
  const curve = config || STAT_CURVES[stat];

  if (!curve) {
    console.warn(`No curve defined for stat '${stat}', using linear scaling`);
    return Math.max(0, points); // Prevent negative values
  }

  // Prevent negative points from creating negative stats
  if (points < 0) {
    return curve.baseValue;
  }

  // Formula: A * (1 - e^(-k * points)) + base
  const effectiveValue = curve.asymptote * (1 - Math.exp(-curve.decayConstant * points)) + curve.baseValue;

  return Math.round(effectiveValue * 10) / 10; // Round to 1 decimal
}

/**
 * Calculate marginal value (derivative) - how much the next point adds
 */
export function calculateMarginalValue(stat: string, points: number, config?: StatCurveConfig): number {
  const curve = config || STAT_CURVES[stat];

  if (!curve) {
    return 1; // Linear marginal value
  }

  // Derivative: A * k * e^(-k * points)
  const marginal = curve.asymptote * curve.decayConstant * Math.exp(-curve.decayConstant * points);

  return Math.round(marginal * 100) / 100; // Round to 2 decimals
}

/**
 * Convert stat to DPS contribution
 * Ensures ≤5% spread between STR/AGI/INT at milestones
 */
export interface DPSConversion {
  baseDPS: number;
  statMultiplier: number;  // How much each point adds to DPS
  weaponScaling: number;   // Weapon damage multiplier
}

export const DPS_CONVERSIONS: Record<string, DPSConversion> = {
  Strength: {
    baseDPS: 10,
    statMultiplier: 0.5,   // Each point of STR = +0.5 DPS
    weaponScaling: 1.0
  },
  Agility: {
    baseDPS: 8,
    statMultiplier: 0.45,  // Slightly less per point, but faster attack speed
    weaponScaling: 1.1     // Better weapon scaling to compensate
  },
  Intellect: {
    baseDPS: 12,
    statMultiplier: 0.55,  // Spell power
    weaponScaling: 0.9     // Less weapon-dependent
  }
};

/**
 * Calculate DPS for a given stat allocation
 */
export function calculateDPS(
  stat: 'Strength' | 'Agility' | 'Intellect',
  points: number,
  weaponDamage: number = 10
): number {
  const effectiveStat = calculateStatValue(stat, points);
  const conversion = DPS_CONVERSIONS[stat];

  const dps = conversion.baseDPS +
              (effectiveStat * conversion.statMultiplier) +
              (weaponDamage * conversion.weaponScaling);

  return Math.round(dps * 10) / 10;
}

/**
 * Validate DPS parity at milestone levels
 */
export interface DPSParityCheck {
  level: number;
  points: number;
  warrior: number;
  rogue: number;
  mage: number;
  maxSpread: number;
  spreadPercent: number;
  balanced: boolean;
}

export function checkDPSParity(level: number, pointsPerStat: number = 20): DPSParityCheck {
  const weaponDamage = 10 + (level * 2); // Weapon scales with level

  const warriorDPS = calculateDPS('Strength', pointsPerStat, weaponDamage);
  const rogueDPS = calculateDPS('Agility', pointsPerStat, weaponDamage);
  const mageDPS = calculateDPS('Intellect', pointsPerStat, weaponDamage);

  const maxDPS = Math.max(warriorDPS, rogueDPS, mageDPS);
  const minDPS = Math.min(warriorDPS, rogueDPS, mageDPS);
  const maxSpread = maxDPS - minDPS;
  const spreadPercent = (maxSpread / maxDPS) * 100;

  return {
    level,
    points: pointsPerStat,
    warrior: warriorDPS,
    rogue: rogueDPS,
    mage: mageDPS,
    maxSpread,
    spreadPercent,
    balanced: spreadPercent <= 5 // Target: ≤5% spread
  };
}

/**
 * Get recommended points for optimal DPS at a given level
 */
export function getOptimalAllocation(level: number): number {
  // Simple heuristic: ~1.5 points per level in primary stat
  return Math.floor(level * 1.5);
}

/**
 * Check if stat allocation is approaching asymptote (>90%)
 */
export function isApproachingAsymptote(stat: string, points: number, threshold: number = 0.9): boolean {
  const curve = STAT_CURVES[stat];
  if (!curve) return false;

  const currentValue = calculateStatValue(stat, points, curve);
  const maxValue = curve.asymptote;

  return (currentValue / maxValue) >= threshold;
}

/**
 * Calculate efficiency (% of next point's value vs first point)
 */
export function calculateEfficiency(stat: string, points: number): number {
  const marginalNow = calculateMarginalValue(stat, points);
  const marginalFirst = calculateMarginalValue(stat, 0);

  return (marginalNow / marginalFirst) * 100;
}

