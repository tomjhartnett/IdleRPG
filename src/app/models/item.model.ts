/** Stat multiplier of an Ancient set piece. */
export const ANCIENT_MULTIPLIER = 1.25;

/**
 * Owner rule (og_d3193e7b): the max Mythic reforge stars (Item.reforgeRank) an item can
 * hold is floor(item level / 10). Level 3 caps at 0 stars, level 25 at 2.
 */
export function maxReforgeRank(itemLevel: number): number {
  if (!Number.isFinite(itemLevel) || itemLevel < 0) return 0;
  return Math.floor(itemLevel / 10);
}

export abstract class Item {
  name: string;
  slot: string;
  level: number;
  rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic";
  imagePath: string;
  stats: {stat: string, amount: number}[];
  maxStats: {stat: string, amount: number}[];
  lastUpdatedWeight: number = 0;
  reinforceLevel: number = 0;

  /**
   * How many times this item has been reforged past the top of the rarity ladder.
   *
   * The rarity ladder terminates at Mythic, which would end the rebirth loop. Once a
   * weapon is Mythic, each further rebirth raises its Reforge Rank instead, so the core
   * loop continues indefinitely without inventing a second reset system.
   */
  reforgeRank: number = 0;

  // Set item properties
  setId?: string;        // ID of the set this item belongs to
  setName?: string;      // Display name of the set

  /** Ancient copy of a set piece (set-token roll after completing a set): +25% stats, gold frame. */
  ancient: boolean = false;

  get reinforceMultiplier(): number {
    return 1 + 0.1 * (this.reinforceLevel || 0); // 10% per level
  }

  /**
   * Each reforge rank is worth roughly one rarity tier of power.
   *
   * Compounding rather than additive so every reforge is worth the same *relative*
   * gain (+25%). Additive scaling made later reforges progressively pointless - at
   * rank 15 the next one was worth +5%, which is a poor trade for resetting the run.
   */
  get reforgeMultiplier(): number {
    return Math.pow(1.25, Math.min(this.reforgeRank || 0, 3000));
  }

  get ancientMultiplier(): number {
    return this.ancient ? ANCIENT_MULTIPLIER : 1;
  }

  /**
   * Combined power scaling from reinforcement (gold) and reforging (rebirth).
   * All stat and damage getters scale by this.
   */
  get powerMultiplier(): number {
    return this.reinforceMultiplier * this.reforgeMultiplier * this.ancientMultiplier;
  }

  /** Max reforge stars for this item: floor(level / 10) (owner rule og_d3193e7b). */
  get reforgeCap(): number {
    return maxReforgeRank(this.level);
  }

  /** Display label for the item's tier, e.g. "Mythic" or "Mythic ★3" (★ = reforge rank; "+N" is smithing). */
  get tierLabel(): string {
    return this.reforgeRank > 0 ? `${this.rarity} ★${this.reforgeRank}` : this.rarity;
  }

  get strength() {
    let base = 0;
    for(let stat of this.stats) {
      if(stat.stat === 'Strength') {
        base += stat.amount;
      }
    }
    return Math.ceil(base * this.powerMultiplier);
  }
  get stamina() {
    let base = 0;
    for(let stat of this.stats) {
      if(stat.stat === 'Stamina') {
        base += stat.amount;
      }
    }
    return Math.ceil(base * this.powerMultiplier);
  }
  get agility() {
    let base = 0;
    for(let stat of this.stats) {
      if(stat.stat === 'Agility') {
        base += stat.amount;
      }
    }
    return Math.ceil(base * this.powerMultiplier);
  }
  get intellect() {
    let base = 0;
    for(let stat of this.stats) {
      if(stat.stat === 'Intellect') {
        base += stat.amount;
      }
    }
    return Math.ceil(base * this.powerMultiplier);
  }
  get spirit() {
    let base = 0;
    for(let stat of this.stats) {
      if(stat.stat === 'Spirit') {
        base += stat.amount;
      }
    }
    return Math.ceil(base * this.powerMultiplier);
  }

  abstract get type(): string;

  abstract get tooltipLines(): string[][];
  abstract get altTooltipLines(): string[][];
  abstract get averagePercent(): number;

  get color(): string {
    // Set items use the teal --rarity-set token so they differ from Mythic
    if (this.setId) {
      return "#2dd4bf"; // --rarity-set
    }

    switch (this.rarity) {
      case 'Common': return "#dedee8";
      case 'Uncommon': return "#4fc75d";
      case 'Rare': return "#6b7bff";
      case 'Epic': return "#b04ee0";
      case 'Legendary': return "#facc15";
      case 'Mythic': return "#f43f5e";
      default: return "#dedee8";
    }
  }

  protected constructor(name: string, slot: string, imagePath: string, level: number, stats: {stat: string, amount: number}[], maxStats: {stat: string, amount: number}[], rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" = "Common", reinforceLevel?: number) {
    this.name = name;
    this.slot = slot;
    this.imagePath = imagePath;
    this.level = level;
    this.stats = stats;
    this.maxStats = maxStats;
    this.rarity = rarity;
    this.reinforceLevel = reinforceLevel ?? 0;
  }

  getStatPercent(statName: string): number | null {
    const actual = this.getStatValue(statName);
    const maxEntry = this.maxStats?.find(s => s.stat === statName);
    if (!maxEntry || !maxEntry.amount) return null;

    const max = Math.ceil(maxEntry.amount * this.powerMultiplier);
    if (max === 0) return null;

    return Math.round((actual / max) * 100);
  }

  getStatValue(statName: string): number {
    const base = this.stats.find(s => s.stat === statName)?.amount || 0;
    return Math.ceil(base * this.powerMultiplier);
  }
}

export abstract class DefensiveItem extends Item {
  _armor: number;
  _maxArmor: number;

  get armor(): number {
    return Math.ceil(this._armor * this.powerMultiplier);
  }

  get armorPercent(): number {
    const rolled = this.armor;
    const max = Math.ceil(this._maxArmor * this.powerMultiplier);
    return Math.round((rolled / max) * 100);
  }

  get tooltipLines(): string[][] {
    return [[this.slot, this.type], [`${this.armor} Armor`]];
  }

  get altTooltipLines(): string[][] {
    return [[this.slot, this.type], [`${this.armor} Armor (${this.armorPercent}%)`]];
  }

  override get averagePercent(): number {
    const percents = [this.armorPercent];
    const relevantStats = ['Strength', 'Stamina', 'Agility', 'Intellect', 'Spirit'];
    for (const stat of relevantStats) {
      const percent = this.getStatPercent(stat);
      if (typeof percent === 'number' && !isNaN(percent)) {
        percents.push(percent);
      }
    }
    const total = percents.reduce((sum, p) => sum + p, 0);

    return Math.round(total / percents.length);
  }

  protected constructor(
    name: string,
    slot: string,
    imagePath: string,
    armor: number,
    maxArmor: number,
    level: number,
    stats: { stat: string; amount: number }[],
    maxStats: { stat: string; amount: number }[],
    rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" = "Common",
    reinforceLevel?: number
  ) {
    super(name, slot, imagePath, level, stats, maxStats, rarity, reinforceLevel);
    this._armor = armor;
    this._maxArmor = maxArmor;
  }
}

export class Armor extends DefensiveItem {
  armorType: "Cloth" | "Leather" | "Mail" | "Plate";

  override get type(): string {
    return this.armorType;
  }

  constructor(
    name: string,
    slot: string,
    imagePath: string,
    armor: number,
    maxArmor: number,
    armorType: "Cloth" | "Leather" | "Mail" | "Plate",
    level: number,
    stats: { stat: string; amount: number }[],
    maxStats: { stat: string; amount: number }[],
    rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" = "Common",
    reinforceLevel?: number
  ) {
    super(name, slot, imagePath, armor, maxArmor, level, stats, maxStats, rarity, reinforceLevel);
    this.armorType = armorType;
  }
}


export class Shield extends DefensiveItem {
  override get type(): string {
    return "Shield";
  }

  constructor(
    name: string,
    slot: string,
    imagePath: string,
    armor: number,
    maxArmor: number,
    level: number,
    stats: { stat: string; amount: number }[],
    maxStats: { stat: string; amount: number }[],
    rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" = "Common",
    reinforceLevel?: number
  ) {
    super(name, slot, imagePath, armor, maxArmor, level, stats, maxStats, rarity, reinforceLevel);
  }
}

/**
 * True when `candidate` is the better weapon on base strength: both are judged with the current
 * weapon's stars and smithing, so a stronger drop is not hidden by bonuses it would not keep.
 * `ratio` is how much better it must be (DPS). The candidate is left unchanged.
 */
export function weaponBeats(candidate: Weapon, current: Weapon, ratio: number): boolean {
  const saved = { r: candidate.reinforceLevel, k: candidate.reforgeRank };
  candidate.reinforceLevel = current.reinforceLevel || 0;
  candidate.reforgeRank = current.reforgeRank || 0;
  const better = parseFloat(candidate.DPS) > parseFloat(current.DPS) * ratio;
  candidate.reinforceLevel = saved.r;
  candidate.reforgeRank = saved.k;
  return better;
}

export class Weapon extends Item {
  _minDamage: number;
  _maxDamage: number;
  _attackSpeed: number;
  _maxMinDamage: number;
  _maxMaxDamage: number;
  _maxAttackSpeed: number;
  weaponType: string;

  get minDamage() {
    return Math.ceil(this._minDamage * this.powerMultiplier);
  }
  get minDamagePercent(): number {
    const rolled = this.minDamage;
    const max = Math.ceil(this._maxMinDamage * this.powerMultiplier);
    return Math.round((rolled / max) * 100);
  }

  get maxDamage() {
    return Math.ceil(this._maxDamage * this.powerMultiplier);
  }
  get maxDamagePercent(): number {
    const rolled = this.maxDamage;
    const max = Math.ceil(this._maxMaxDamage * this.powerMultiplier);
    return Math.round((rolled / max) * 100);
  }

  get attackSpeed() {
    // Floored: at high reinforcement or reforge ranks this rounds to 0.00, and
    // callers divide damage by it to get DPS - which yields Infinity.
    const scaled = this._attackSpeed / this.powerMultiplier;
    return Math.max(0.05, parseFloat(scaled.toFixed(2)));
  }
  get attackSpeedPercent(): number {
    const rolled = this.attackSpeed;
    const max = parseFloat((this._maxAttackSpeed / this.powerMultiplier).toFixed(2));
    return Math.round((max / rolled) * 100);
  }

  get type(): string {
    return this.weaponType;
  }

  get DPS(): string {
    return ((this.minDamage + this.maxDamage) / this.attackSpeed).toFixed(2);
  }
  get maxDPSPercent(): string {
    const rolled = parseFloat(this.DPS); // your existing DPS getter returns a string
    const max = (this._maxMinDamage + this._maxMaxDamage) / this._maxAttackSpeed;

    return Math.round((rolled / max) * 100).toFixed(0);
  }

  get tooltipLines(): string[][] {
    return [[this.slot, this.type], [`${this.minDamage} - ${this.maxDamage} Damage`, `Speed ${this.attackSpeed.toFixed(2)}`], [`(${this.DPS} damage per second)`]];
  }
  get altTooltipLines(): string[][] {
    return [[this.slot, this.type], [`${this.minDamage} (${this.minDamagePercent}%) - ${this.maxDamage} (${this.maxDamagePercent}%) Damage`, `Speed ${this.attackSpeed.toFixed(2)} (${this.attackSpeedPercent}%)`], [`(${this.DPS} (${this.maxDPSPercent}%) damage per second)`]];
  }

  override get averagePercent(): number {
    return parseFloat(this.maxDPSPercent);
  }

  constructor(name: string, slot: string, imagePath: string, minDamage: number, maxDamage: number, attackSpeed: number, maxMinDamage: number, maxMaxDamage: number, maxAttackSpeed: number, weaponType: string, level: number, stats: {stat: string, amount: number}[], maxStats: {stat: string, amount: number}[], rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" = "Common", reinforceLevel?: number) {
    super(name, slot, imagePath, level, stats, maxStats, rarity, reinforceLevel);
    this._minDamage = minDamage;
    this._maxDamage = maxDamage;
    this._attackSpeed = attackSpeed;
    this._maxMinDamage = maxMinDamage;
    this._maxMaxDamage = maxMaxDamage;
    this._maxAttackSpeed = maxAttackSpeed;
    this.weaponType = weaponType;
  }
}

/** Rarity ladder, weakest to strongest. Mythic is the top of the ladder. */
export const RARITY_ORDER: Item['rarity'][] =
  ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"];

/**
 * The next rarity up, or null if already at the top.
 *
 * Returning null (rather than defaulting to a rarity) is deliberate: callers must
 * decide explicitly what happens past Mythic. A previous default of "Uncommon" here
 * would have downgraded a Mythic weapon five tiers.
 */
export function nextRarity(rarity: Item['rarity']): Item['rarity'] | null {
  const index = RARITY_ORDER.indexOf(rarity);
  if (index < 0 || index >= RARITY_ORDER.length - 1) return null;
  return RARITY_ORDER[index + 1];
}
