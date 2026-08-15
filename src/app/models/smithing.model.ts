/**
 * Smithing 2.0 - Temper & Imbue
 *
 * Advanced item enhancement system
 * - Temper: Raise min damage/armor toward cap (no RNG, no deletion)
 * - Imbue: Add one affix if slot is open (limited uses, cost scaling)
 */

import { Item, Weapon, Armor, Shield } from './item.model';

export interface TemperResult {
  success: boolean;
  newMinValue?: number;
  goldSpent: number;
  error?: string;
}

export interface ImbueResult {
  success: boolean;
  affixAdded?: string;
  goldSpent: number;
  error?: string;
}

/**
 * Calculate temper cost (scales with item level and current progress)
 */
export function calculateTemperCost(
  item: Item,
  currentMin: number,
  maxValue: number
): number {
  const progressPercent = (currentMin / maxValue) * 100;
  const baseGold = item.level * 10;

  // Cost increases exponentially as you approach cap
  // 0-50%: 1x cost, 50-75%: 2x cost, 75-90%: 4x cost, 90-100%: 8x cost
  let multiplier = 1;
  if (progressPercent >= 90) multiplier = 8;
  else if (progressPercent >= 75) multiplier = 4;
  else if (progressPercent >= 50) multiplier = 2;

  return Math.ceil(baseGold * multiplier);
}

/**
 * Temper a weapon (raise min damage toward max)
 */
export function temperWeapon(
  weapon: Weapon,
  playerGold: number
): TemperResult {
  if (!(weapon instanceof Weapon)) {
    return {
      success: false,
      goldSpent: 0,
      error: 'Item is not a weapon'
    };
  }

  // Check if already at cap
  const currentMinDamage = Math.ceil(weapon._minDamage * weapon.reinforceMultiplier);
  const maxMinDamage = Math.ceil(weapon._maxMinDamage * weapon.reinforceMultiplier);

  if (currentMinDamage >= maxMinDamage) {
    return {
      success: false,
      goldSpent: 0,
      error: 'Min damage already at cap'
    };
  }

  const cost = calculateTemperCost(weapon, currentMinDamage, maxMinDamage);

  if (playerGold < cost) {
    return {
      success: false,
      goldSpent: 0,
      error: `Not enough gold. Need ${cost}, have ${playerGold}`
    };
  }

  // Increase min damage by 10% of remaining gap
  const gap = maxMinDamage - currentMinDamage;
  const increase = Math.max(1, Math.ceil(gap * 0.1));
  const newMin = Math.min(maxMinDamage, currentMinDamage + increase);

  // Update the base min damage value (accounting for reinforce multiplier)
  weapon._minDamage = Math.ceil(newMin / weapon.reinforceMultiplier);

  return {
    success: true,
    newMinValue: newMin,
    goldSpent: cost
  };
}

/**
 * Temper armor (raise armor value toward cap)
 */
export function temperArmor(
  armor: Armor | Shield,
  playerGold: number
): TemperResult {
  if (!(armor instanceof Armor || armor instanceof Shield)) {
    return {
      success: false,
      goldSpent: 0,
      error: 'Item is not armor'
    };
  }

  // Check if already at cap
  const currentArmor = Math.ceil(armor._armor * armor.reinforceMultiplier);
  const maxArmor = Math.ceil(armor._maxArmor * armor.reinforceMultiplier);

  if (currentArmor >= maxArmor) {
    return {
      success: false,
      goldSpent: 0,
      error: 'Armor already at cap'
    };
  }

  const cost = calculateTemperCost(armor, currentArmor, maxArmor);

  if (playerGold < cost) {
    return {
      success: false,
      goldSpent: 0,
      error: `Not enough gold. Need ${cost}, have ${playerGold}`
    };
  }

  // Increase armor by 10% of remaining gap
  const gap = maxArmor - currentArmor;
  const increase = Math.max(1, Math.ceil(gap * 0.1));
  const newArmor = Math.min(maxArmor, currentArmor + increase);

  // Update the base armor value (accounting for reinforce multiplier)
  armor._armor = Math.ceil(newArmor / armor.reinforceMultiplier);

  return {
    success: true,
    newMinValue: newArmor,
    goldSpent: cost
  };
}

/**
 * Maximum affixes per item
 */
export const MAX_AFFIXES_PER_ITEM = 3;

/**
 * Available affixes to imbue
 */
export const AVAILABLE_AFFIXES = [
  'of Strength',
  'of Agility',
  'of Intellect',
  'of Stamina',
  'of Spirit',
  'of the Bear', // +HP
  'of Haste',    // +Attack Speed
  'of Precision' // +Crit Chance
];

/**
 * Calculate imbue cost (scales with item level and existing affixes)
 */
export function calculateImbueCost(
  item: Item,
  currentAffixes: number
): number {
  const baseGold = item.level * 50;

  // Cost doubles for each existing affix
  const multiplier = Math.pow(2, currentAffixes);

  return Math.ceil(baseGold * multiplier);
}

/**
 * Count current affixes on item (simplified - checks name for affix keywords)
 */
export function countAffixes(item: Item): number {
  let count = 0;
  const name = item.name.toLowerCase();

  for (const affix of AVAILABLE_AFFIXES) {
    if (name.includes(affix.toLowerCase())) {
      count++;
    }
  }

  return count;
}

/**
 * Imbue an item with a random affix
 */
export function imbueItem(
  item: Item,
  playerGold: number
): ImbueResult {
  const currentAffixes = countAffixes(item);

  // Check if item has affix slots available
  if (currentAffixes >= MAX_AFFIXES_PER_ITEM) {
    return {
      success: false,
      goldSpent: 0,
      error: 'Item already has maximum affixes'
    };
  }

  const cost = calculateImbueCost(item, currentAffixes);

  if (playerGold < cost) {
    return {
      success: false,
      goldSpent: 0,
      error: `Not enough gold. Need ${cost}, have ${playerGold}`
    };
  }

  // Select random affix that isn't already on the item
  const availableAffixes = AVAILABLE_AFFIXES.filter(affix =>
    !item.name.toLowerCase().includes(affix.toLowerCase())
  );

  if (availableAffixes.length === 0) {
    return {
      success: false,
      goldSpent: 0,
      error: 'No available affixes for this item'
    };
  }

  const affix = availableAffixes[Math.floor(Math.random() * availableAffixes.length)];

  // Add affix to item name
  item.name = `${item.name} ${affix}`;

  // Apply affix bonus to item (simplified - just adds to stats)
  const bonusValue = Math.ceil(item.level * 0.5);

  if (affix === 'of Strength') {
    const strStat = item.stats.find(s => s.stat === 'Strength');
    if (strStat) strStat.amount += bonusValue;
    else item.stats.push({ stat: 'Strength', amount: bonusValue });
  } else if (affix === 'of Agility') {
    const agiStat = item.stats.find(s => s.stat === 'Agility');
    if (agiStat) agiStat.amount += bonusValue;
    else item.stats.push({ stat: 'Agility', amount: bonusValue });
  } else if (affix === 'of Intellect') {
    const intStat = item.stats.find(s => s.stat === 'Intellect');
    if (intStat) intStat.amount += bonusValue;
    else item.stats.push({ stat: 'Intellect', amount: bonusValue });
  } else if (affix === 'of Stamina') {
    const staStat = item.stats.find(s => s.stat === 'Stamina');
    if (staStat) staStat.amount += bonusValue;
    else item.stats.push({ stat: 'Stamina', amount: bonusValue });
  } else if (affix === 'of Spirit') {
    const spiStat = item.stats.find(s => s.stat === 'Spirit');
    if (spiStat) spiStat.amount += bonusValue;
    else item.stats.push({ stat: 'Spirit', amount: bonusValue });
  }

  return {
    success: true,
    affixAdded: affix,
    goldSpent: cost
  };
}

/**
 * Validate smithing operation
 */
export function validateSmithingOperation(
  item: Item,
  operation: 'temper' | 'imbue',
  playerGold: number
): { valid: boolean; reason?: string } {
  if (!item) {
    return { valid: false, reason: 'No item provided' };
  }

  if (playerGold < 0) {
    return { valid: false, reason: 'Invalid gold amount' };
  }

  if (operation === 'temper') {
    if (item instanceof Weapon) {
      const currentMinDamage = Math.ceil(item._minDamage * item.reinforceMultiplier);
      const maxMinDamage = Math.ceil(item._maxMinDamage * item.reinforceMultiplier);
      if (currentMinDamage >= maxMinDamage) {
        return { valid: false, reason: 'Already at max' };
      }
    } else if (item instanceof Armor || item instanceof Shield) {
      const currentArmor = Math.ceil(item._armor * item.reinforceMultiplier);
      const maxArmor = Math.ceil(item._maxArmor * item.reinforceMultiplier);
      if (currentArmor >= maxArmor) {
        return { valid: false, reason: 'Already at max' };
      }
    } else {
      return { valid: false, reason: 'Item cannot be tempered' };
    }
  }

  if (operation === 'imbue') {
    const currentAffixes = countAffixes(item);
    if (currentAffixes >= MAX_AFFIXES_PER_ITEM) {
      return { valid: false, reason: 'Max affixes reached' };
    }
  }

  return { valid: true };
}

/**
 * Calculate total gold spent on smithing for an item
 */
export function calculateTotalSmithingCost(
  temperCount: number,
  imbueCount: number,
  itemLevel: number
): number {
  let total = 0;

  // Temper costs (assuming average progress)
  const avgTemperCost = itemLevel * 10 * 2; // Assume 2x multiplier on average
  total += temperCount * avgTemperCost;

  // Imbue costs (exponential)
  for (let i = 0; i < imbueCount; i++) {
    total += itemLevel * 50 * Math.pow(2, i);
  }

  return total;
}

