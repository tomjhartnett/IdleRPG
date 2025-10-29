/**
 * Set Conversion System (Controlled Craft)
 *
 * Allows players to spend Set Tokens to convert items into desired set pieces
 * - Spend Set Token + same-tier piece → convert to target set (same slot)
 * - Weekly token cap prevents unlimited farming
 * - Preserves item rolls (stats stay the same)
 * - No rarity uplift (Epic → Epic only)
 */

export interface SetConversion {
  sourceItem: {
    slot: string;
    tier: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
    currentSetId?: string;
  };
  targetSetId: string;
  cost: number; // Set Tokens required
}

export interface ConversionResult {
  success: boolean;
  error?: string;
  newSetId?: string;
  tokensSpent?: number;
}

/**
 * Weekly token earning limits
 */
export const WEEKLY_TOKEN_CAP = 50;

/**
 * Set Token costs by tier
 */
export const SET_CONVERSION_COSTS: Record<string, number> = {
  'Common': 1,
  'Uncommon': 2,
  'Rare': 5,
  'Epic': 10,
  'Legendary': 25,
  'Mythic': 100
};

/**
 * Check if conversion is valid
 */
export function canConvertItem(
  conversion: SetConversion,
  availableTokens: number,
  targetSetSlots: string[]
): { valid: boolean; error?: string } {
  // Check if slot is valid for target set
  if (!targetSetSlots.includes(conversion.sourceItem.slot)) {
    return {
      valid: false,
      error: `Target set does not have ${conversion.sourceItem.slot} slot`
    };
  }

  // Check if player has enough tokens
  const cost = SET_CONVERSION_COSTS[conversion.sourceItem.tier];
  if (availableTokens < cost) {
    return {
      valid: false,
      error: `Not enough tokens. Need ${cost}, have ${availableTokens}`
    };
  }

  // Check if already the target set
  if (conversion.sourceItem.currentSetId === conversion.targetSetId) {
    return {
      valid: false,
      error: 'Item is already part of the target set'
    };
  }

  return { valid: true };
}

/**
 * Calculate conversion cost for an item
 */
export function getConversionCost(tier: string): number {
  return SET_CONVERSION_COSTS[tier] || 0;
}

/**
 * Perform set conversion
 */
export function convertItemToSet(
  conversion: SetConversion,
  availableTokens: number,
  targetSetSlots: string[]
): ConversionResult {
  // Validate conversion
  const validation = canConvertItem(conversion, availableTokens, targetSetSlots);
  if (!validation.valid) {
    return {
      success: false,
      error: validation.error
    };
  }

  const cost = SET_CONVERSION_COSTS[conversion.sourceItem.tier];

  return {
    success: true,
    newSetId: conversion.targetSetId,
    tokensSpent: cost
  };
}

/**
 * Weekly token tracking
 */
export interface WeeklyTokens {
  weekStart: number;     // Timestamp of week start
  tokensEarned: number;  // Tokens earned this week
  weekNumber: number;    // Week number for tracking
}

/**
 * Get current week number
 */
export function getCurrentWeek(): number {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24));
  return Math.floor(dayOfYear / 7);
}

/**
 * Check if it's a new week
 */
export function isNewWeek(lastWeek: number): boolean {
  return getCurrentWeek() !== lastWeek;
}

/**
 * Reset weekly token counter if new week
 */
export function updateWeeklyTokens(current: WeeklyTokens): WeeklyTokens {
  const currentWeek = getCurrentWeek();

  if (isNewWeek(current.weekNumber)) {
    return {
      weekStart: Date.now(),
      tokensEarned: 0,
      weekNumber: currentWeek
    };
  }

  return current;
}

/**
 * Award set tokens with weekly cap enforcement
 */
export function awardSetTokens(
  amount: number,
  currentTotal: number,
  weeklyTracking: WeeklyTokens
): { awarded: number; newTotal: number; weeklyEarned: number; capped: boolean } {
  // Update weekly tracking
  const updated = updateWeeklyTokens(weeklyTracking);

  // Calculate how many can be earned this week
  const remainingThisWeek = WEEKLY_TOKEN_CAP - updated.tokensEarned;
  const actualAwarded = Math.min(amount, remainingThisWeek);

  return {
    awarded: actualAwarded,
    newTotal: currentTotal + actualAwarded,
    weeklyEarned: updated.tokensEarned + actualAwarded,
    capped: actualAwarded < amount
  };
}

/**
 * Get remaining tokens for the week
 */
export function getRemainingWeeklyTokens(weeklyTracking: WeeklyTokens): number {
  const updated = updateWeeklyTokens(weeklyTracking);
  return Math.max(0, WEEKLY_TOKEN_CAP - updated.tokensEarned);
}

/**
 * Batch conversion validation
 */
export function canConvertBatch(
  conversions: SetConversion[],
  availableTokens: number
): { valid: boolean; totalCost: number; error?: string } {
  let totalCost = 0;

  for (const conversion of conversions) {
    const cost = SET_CONVERSION_COSTS[conversion.sourceItem.tier];
    totalCost += cost;
  }

  if (totalCost > availableTokens) {
    return {
      valid: false,
      totalCost,
      error: `Not enough tokens for batch conversion. Need ${totalCost}, have ${availableTokens}`
    };
  }

  return { valid: true, totalCost };
}

/**
 * Convert multiple items at once
 */
export function convertBatch(
  conversions: SetConversion[],
  availableTokens: number,
  allSetSlots: Map<string, string[]> // setId -> valid slots
): {
  successful: number;
  failed: number;
  totalCost: number;
  results: ConversionResult[]
} {
  const results: ConversionResult[] = [];
  let successful = 0;
  let failed = 0;
  let totalCost = 0;
  let remainingTokens = availableTokens;

  for (const conversion of conversions) {
    const targetSlots = allSetSlots.get(conversion.targetSetId) || [];
    const result = convertItemToSet(conversion, remainingTokens, targetSlots);

    results.push(result);

    if (result.success) {
      successful++;
      totalCost += result.tokensSpent!;
      remainingTokens -= result.tokensSpent!;
    } else {
      failed++;
    }
  }

  return { successful, failed, totalCost, results };
}

/**
 * Estimate weekly token income from bosses
 */
export function estimateWeeklyTokenIncome(
  bossesDefeated: number[],
  canDefeatBosses: boolean[]
): number {
  // From P1.9: Milestone bosses give tokens
  // Lv 5: 1 token, Lv 10: 2 tokens, Lv 25: 5 tokens, Lv 50: 10 tokens
  const bossRewards = [1, 2, 5, 10];

  let weeklyIncome = 0;
  for (let i = 0; i < canDefeatBosses.length; i++) {
    if (canDefeatBosses[i] && !bossesDefeated.includes([5, 10, 25, 50][i])) {
      weeklyIncome += bossRewards[i];
    }
  }

  return weeklyIncome;
}

/**
 * Calculate conversion efficiency (tokens per slot)
 */
export function calculateConversionEfficiency(
  targetSetSlots: number,
  piecesOwned: number,
  tier: string
): { slotsNeeded: number; totalCost: number; efficiency: number } {
  const slotsNeeded = Math.max(0, targetSetSlots - piecesOwned);
  const costPerPiece = SET_CONVERSION_COSTS[tier];
  const totalCost = slotsNeeded * costPerPiece;

  // Efficiency: how many pieces per token
  const efficiency = totalCost > 0 ? slotsNeeded / totalCost : 0;

  return {
    slotsNeeded,
    totalCost,
    efficiency
  };
}

/**
 * Recommend best conversion targets
 */
export function recommendConversions(
  currentItems: { slot: string; setId?: string; tier: string }[],
  targetSetId: string,
  targetSetSlots: string[],
  availableTokens: number
): { slot: string; cost: number; priority: 'high' | 'medium' | 'low' }[] {
  const recommendations: { slot: string; cost: number; priority: 'high' | 'medium' | 'low' }[] = [];

  // Find slots that need conversion
  const setCount = currentItems.filter(item => item.setId === targetSetId).length;

  for (const item of currentItems) {
    // Skip if already target set
    if (item.setId === targetSetId) continue;

    // Skip if slot not in target set
    if (!targetSetSlots.includes(item.slot)) continue;

    const cost = SET_CONVERSION_COSTS[item.tier];

    // Priority based on set completion
    let priority: 'high' | 'medium' | 'low' = 'low';
    if (setCount === 1) priority = 'high'; // Getting 2-piece
    else if (setCount === 3) priority = 'high'; // Getting 4-piece
    else if (setCount === 5) priority = 'high'; // Getting 6-piece
    else if (setCount < 6) priority = 'medium';

    recommendations.push({ slot: item.slot, cost, priority });
  }

  // Sort by priority, then by cost
  return recommendations.sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    }
    return a.cost - b.cost;
  });
}

