import {Injectable} from '@angular/core';
import { devLog } from './dev-log';
import {Armor, Item, Shield, Weapon} from "../models/item.model";
import {pickItemIcon, pickArmorIcon, ARMOR_ICON_POOLS, ITEM_ICON_POOLS, ARMOR_SLOTS, ItemIcon} from "../data/art";
import {RelicManagerService} from "./relic-manager.service";
import {ITEM_SETS, getRandomSet, getAvailableSets} from "../models/item-set.model";
import {random} from "../utils/rng";

@Injectable({
  providedIn: 'root'
})
export class ItemGeneratorService {

  slots = ["Head", "Neck", "Shoulders", "Back", "Chest", "Wrists", "Hands", "Waist", "Legs", "Feet", "Finger", "Trinket", "Main Hand", "Off Hand"];
  mainHandTypes = ["Sword", "Mace", "Dagger"];
  offHandTypes = ["Shield", "Offhand Dagger"];
  _itemName: Map<string, string[]> = new Map<string, string[]>();

  constructor(
    private relicService: RelicManagerService
  ) {
    this._itemName.set("Head", ["Helmet", "Helm"]);
    this._itemName.set("Neck", ["Amulet", "Necklace"]);
    this._itemName.set("Shoulders", ["Pauldrons", "Shoulder-guards"]);
    this._itemName.set("Back", ["Cape", "Mantle"]);
    this._itemName.set("Chest", ["Chestplate", "Breastplate"]);
    this._itemName.set("Wrists", ["Greaves", "Wrist-guards"]);
    this._itemName.set("Hands", ["Gloves", "Mittens"]);
    this._itemName.set("Waist", ["Belt", "Clincher"]);
    this._itemName.set("Legs", ["Pants", "Leg-guards"]);
    this._itemName.set("Feet", ["Shoes", "Boots"]);
    this._itemName.set("Finger", ["Ring"]);
    this._itemName.set("Trinket", ["Trinket", "Bauble"]);

    this._itemName.set("Shield", ["Shield", "Buckler"]);
    this._itemName.set("Offhand Dagger", ["Dagger", "Needle"]);
    this._itemName.set("Sword", ["Sword", "Broadsword"]);
    this._itemName.set("Mace", ["Mace", "Hammer"]);
    this._itemName.set("Dagger", ["Dagger", "Blade"]);
  }

  generateItem(level: number, rarity?: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" | "Random", slot?: string, avoidWeapon?: boolean, minRarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" = "Common"): Item {
    if (!rarity || rarity === "Random") {
      rarity = this.getRandomRarity(minRarity, this.relicService.totalRareDropBonus * 100);
    }

    let item: Item;
    if (!slot) {
      // All slots available - just pick randomly
      slot = this.slots[this._getRandomInt(this.slots.length)];
    }

    if (avoidWeapon && slot == "Main Hand") {
      const availableSlots = this.slots.filter(s => s !== "Main Hand" && s !== "Off Hand");
      // Only reroll if we have non-weapon slots available
      if (availableSlots.length > 0) {
        slot = availableSlots[this._getRandomInt(availableSlots.length)];
      }
      // If no non-weapon slots available, keep Main Hand (better than crashing)
    }

    if (slot == "Main Hand") {
      const type = this.mainHandTypes[this._getRandomInt(this.mainHandTypes.length)];
      const weaponStats = this.getWeaponStats(level, rarity);
      const ico = this.pickIcon(type);
      item = new Weapon(this.getRandomName(type, undefined, undefined, ico?.noun), slot, this.getRandomImage(type, ico), weaponStats.minDamage, weaponStats.maxDamage, weaponStats.attackSpeed, weaponStats.maxMinDamage, weaponStats.maxMaxDamage, weaponStats.maxAttackSpeed, type, level, weaponStats.stats, weaponStats.maxStats, rarity);
    } else if (slot == "Off Hand") {
      const type = this.offHandTypes[this._getRandomInt(this.offHandTypes.length)];
      if (type == 'Offhand Dagger') {
        const weaponStats = this.getWeaponStats(level, rarity);
        const ico = this.pickIcon(type);
        item = new Weapon(this.getRandomName(type, weaponStats.stats, rarity, ico?.noun), slot, this.getRandomImage(type, ico), weaponStats.minDamage, weaponStats.maxDamage, weaponStats.attackSpeed, weaponStats.maxMinDamage, weaponStats.maxMaxDamage, weaponStats.maxAttackSpeed, type, level, weaponStats.stats, weaponStats.maxStats, rarity);
      } else if (type == 'Shield') {
        const armorStats = this.getShieldStats(level, rarity);
        const ico = this.pickIcon(type);
        item = new Shield(this.getRandomName(type, undefined, undefined, ico?.noun), slot, this.getRandomImage(type, ico), armorStats.armor, armorStats.maxArmor, level, armorStats.stats, armorStats.maxStats, rarity);
      }
    } else {
      const armorStats = this.getArmorStats(level, rarity);
      // Type first, then an icon of that type, then the name from the icon's noun.
      const ico = ARMOR_SLOTS.includes(slot) ? pickArmorIcon(armorStats.armorType, slot, m => this._getRandomInt(m)) : this.pickIcon(slot);
      item = new Armor(this.getRandomName(slot, undefined, undefined, ico?.noun), slot, this.getRandomImage(slot, ico), armorStats.armor, armorStats.maxArmor, armorStats.armorType, level, armorStats.stats, armorStats.maxStats, rarity);
    }

    return item!;
  }

  getMinDropRarity(monsterRarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Boss"): "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" {
    switch (monsterRarity) {
      case "Boss": return "Legendary";
      case "Legendary": return "Epic";
      case "Epic": return "Rare";
      case "Rare": return "Uncommon";
      case "Uncommon": return "Common";
      case "Common":
      default: return "Common";
    }
  }

  private getRandomRarity(
    minRarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" = "Common",
    rareBonusPct: number = 0   // e.g. 5 for +5% Rare from relic
  ): "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" {
    // 1) base % chances (sum to 100)
    const base = {
      Common:  51,
      Uncommon:25,
      Rare:    14,
      Epic:     7,
      Legendary:2,
      Mythic:   1
    };

    // 2) adjust Rare & Common
    const adjRare   = base.Rare   + rareBonusPct;
    const adjCommon = Math.max(0, base.Common - rareBonusPct);

    // 3) rebuild cumulative ranges
    const order: Array<keyof typeof base> = ["Common","Uncommon","Rare","Epic","Legendary","Mythic"];
    const probs = {
      Common:  adjCommon,
      Uncommon:base.Uncommon,
      Rare:    adjRare,
      Epic:    base.Epic,
      Legendary:base.Legendary,
      Mythic:  base.Mythic
    };

    // ensure total is 100 (tiny floating‐point fix)
    const total = Object.values(probs).reduce((a,b) => a+b, 0);
    if (total !== 100) {
      // scale down/up proportionally
      const scale = 100 / total;
      order.forEach(r => (probs[r] = probs[r] * scale));
    }

    // 4) roll
    const roll = random() * 100;
    let cumulative = 0;
    let rolled: keyof typeof base = "Common";
    for (const key of order) {
      cumulative += probs[key];
      if (roll < cumulative) {
        rolled = key;
        break;
      }
    }

    // 5) respect minRarity floor
    const minIndex    = order.indexOf(minRarity);
    const rolledIndex = order.indexOf(rolled);
    return order[Math.max(minIndex, rolledIndex)];
  }


  upgradeWeapon(weapon: Weapon, newRarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic"): Weapon {
    // const originalDps = (weapon.minDamage + weapon.maxDamage) / weapon.attackSpeed;

    let bestDps = 0;
    let bestRoll!: {minDamage: number, maxDamage: number, attackSpeed: number, stats: { stat: string, amount: number }[], maxMinDamage: number, maxMaxDamage: number, maxAttackSpeed: number, maxStats: { stat: string, amount: number }[] };

    // Try up to 10 times to roll better DPS
    for (let i = 0; i < 10; i++) {
      const roll = this.getWeaponStats(weapon.level, newRarity, weapon.stats.map(s => ({ stat: s.stat })));
      const newDps = (roll.minDamage + roll.maxDamage) / roll.attackSpeed;

      if (newDps > bestDps) {
        bestDps = newDps;
        bestRoll = roll;
      }
    }

    // Apply the new, stronger stats
    weapon._minDamage = bestRoll.minDamage;
    weapon._maxDamage = bestRoll.maxDamage;
    weapon._attackSpeed = bestRoll.attackSpeed;
    weapon._maxMinDamage = bestRoll.maxMinDamage;
    weapon._maxMaxDamage = bestRoll.maxMaxDamage;
    weapon._maxAttackSpeed = bestRoll.maxAttackSpeed;
    weapon.stats = bestRoll.stats;
    weapon.maxStats = bestRoll.maxStats;
    weapon.rarity = newRarity;

    return weapon;
  }

  getStatCountForRarity(rarity: string): number {
    switch (rarity) {
      case "Mythic": return 5;
      case "Legendary": return 4;
      case "Epic": return 3;
      case "Rare": return 2;
      case "Uncommon": return 1;
      default: return 0;
    }
  }

  getWeaponStats(level: number, rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic", minStats: { stat: string }[] = []): {
    minDamage: number;
    maxDamage: number;
    attackSpeed: number;
    stats: { stat: string, amount: number }[];
    maxMinDamage: number;
    maxMaxDamage: number;
    maxAttackSpeed: number;
    maxStats: { stat: string, amount: number }[];
  } {
    const skew = this.getRaritySkewPercent(rarity);

    const roll = this._getRandomInt(skew);
    const reduction = (roll / skew) * 0.7;
    const attackSpeed = Math.max(0.8, 1.5 - reduction);

    const minDamage = Math.round(2 * level * (1 + ((this._getRandomInt(skew / 2) + skew) / 100)));
    const maxDamage = Math.round(2 * level * 1.5 * (1 + (2 * (this._getRandomInt(skew / 2) + skew) / 100)));

    // Ensure we include minStats first, then fill up to rarity limit
    const totalStatsNeeded = this.getStatCountForRarity(rarity);
    const statNames = ["Strength", "Stamina", "Agility", "Intellect", "Spirit"];
    const picked = new Set<string>();
    const stats: { stat: string, amount: number }[] = [];
    const maxStats: { stat: string, amount: number }[] = [];

    for (const s of minStats) {
      picked.add(s.stat);
      const amount = Math.round(level * (1 + this._getRandomInt(skew) / 100));
      const maxAmount = Math.round(level * (1 + skew / 100));
      stats.push({ stat: s.stat, amount });
      maxStats.push({ stat: s.stat, amount: maxAmount });
    }

    const remainingStats = statNames.filter(s => !picked.has(s));
    while (stats.length < totalStatsNeeded && remainingStats.length > 0) {
      const stat = remainingStats.splice(this._getRandomInt(remainingStats.length), 1)[0];
      const amount = Math.round(level * (1 + this._getRandomInt(skew) / 100));
      const maxAmount = Math.round(level * (1 + skew / 100));
      stats.push({ stat, amount });
      maxStats.push({ stat, amount: maxAmount });
    }

    return {
      minDamage,
      maxDamage,
      attackSpeed,
      stats,
      maxMinDamage: Math.round(2 * level * (1 + (1.5 * skew) / 100)),
      maxMaxDamage: Math.round(2 * level * 1.5 * (1 + (3.0 * skew) / 100)),
      maxAttackSpeed: 0.8,
      maxStats
    };
  }

  getShieldStats(level: number, rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" = "Common"): {
    armor: number;
    stats: { stat: string, amount: number }[];
    maxArmor: number;
    maxStats: { stat: string, amount: number }[];
  } {
    const skew = this.getRaritySkewPercent(rarity);
    const armor = Math.round(level * (1 + ((this._getRandomInt(skew / 2) + skew) / 100)));
    const {stats, maxStats} = this.getRandomStats(level, rarity);

    return {
      armor,
      stats,
      maxArmor: Math.round(level * 2 * (1 + (1.5 * skew) / 100)),
      maxStats
    };
  }

  getArmorStats(level: number, rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" = "Common"): {
    armor: number;
    armorType: "Cloth" | "Leather" | "Mail" | "Plate";
    stats: { stat: string, amount: number }[];
    maxArmor: number;
    maxStats: { stat: string, amount: number }[];
  } {
    const skew = this.getRaritySkewPercent(rarity);
    const armor = Math.round(level * 2 * (1 + ((this._getRandomInt(skew / 2) + skew) / 100)));
    const {stats, maxStats} = this.getRandomStats(level, rarity);

    return {
      armor,
      armorType: this.getRandomArmorType(),
      stats,
      maxArmor: Math.round(level * 2 * (1 + (1.5 * skew) / 100)),
      maxStats
    };
  }


  getRandomStats(
    level: number,
    rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic"
  ): { stats: {stat: string, amount: number}[], maxStats: {stat: string, amount: number}[] } {
    const statNames = ["Strength", "Stamina", "Agility", "Intellect", "Spirit"];
    const draws = this.getStatCountForRarity(rarity);
    const pickedStats: string[] = [];

    while (pickedStats.length < draws) {
      const statName = statNames[this._getRandomInt(statNames.length)];
      if (!pickedStats.includes(statName)) {
        pickedStats.push(statName);
      }
    }

    const skew = this.getRaritySkewPercent(rarity);
    const stats = pickedStats.map(stat => {
      const roll = this._getRandomInt(skew);
      return {
        stat,
        amount: Math.round(level * (1 + roll / 100))
      };
    });

    const maxStats = pickedStats.map(stat => ({
      stat,
      amount: Math.round(level * (1 + skew / 100))
    }));

    return { stats, maxStats };
  }


  getRandomArmorType(): "Cloth" | "Leather" | "Mail" | "Plate" {
    const r = this._getRandomInt(4);
    switch (r) {
      case 3: return "Plate";
      case 2: return "Mail";
      case 1: return "Leather";
      default: return "Cloth";
    }
  }

  getRaritySkewPercent(rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic"): number {
    switch (rarity) {
      case "Common": return 5;
      case "Uncommon": return 12;
      case "Rare": return 25;
      case "Epic": return 40;
      case "Legendary": return 60;
      case "Mythic": return 85;
      default: return 5;
    }
  }

  /**
   * Get stat skew for set items (2.0x multiplier - best in slot)
   * Set items get 100% stat bonus (better than Mythic's 85%)
   */
  getSetItemSkewPercent(): number {
    return 100; // 2.0x multiplier (level * 2.0)
  }

  getRandomName(identifier: string, stats?: {stat: string, amount: number}[], rarity?: string, noun?: string): string {
    const rarityPrefix = this.getPrefixForRarity(rarity);
    const legacyBase = this._getRandomItemName(identifier); // always drawn so seeded sims keep the same RNG stream
    const base = noun || legacyBase;
    const suffix = this.getSuffixFromStats(stats);
    return `${rarityPrefix} ${base} of the ${suffix}`;
  }

  getPrefixForRarity(rarity?: string): string {
    const common = this._prefixes.slice(0, 10);
    const uncommon = this._prefixes.slice(10, 20);
    const rare = this._prefixes.slice(20, 30);
    const epic = this._prefixes.slice(30, 40);
    const legendary = this._prefixes.slice(40, 50);
    const mythic = this._prefixes.slice(50, 60);

    switch (rarity) {
      case "Mythic": return this._randomFrom(mythic);
      case "Legendary": return this._randomFrom(legendary);
      case "Epic": return this._randomFrom(epic);
      case "Rare": return this._randomFrom(rare);
      case "Uncommon": return this._randomFrom(uncommon);
      default: return this._randomFrom(common);
    }
  }

  _randomFrom(arr: string[]): string {
    return arr[this._getRandomInt(arr.length)];
  }

  getSuffixFromStats(stats?: {stat: string, amount: number}[]): string {
    if (!stats || stats.length === 0) return this._getRandomAdj();

    // Score suffixes by matching stat weights
    const suffixWeights: { [key: string]: number } = {};

    for (const {stat, amount} of stats) {
      const suffixes = this._suffixesByStat[stat as keyof typeof this._suffixesByStat];
      if (!suffixes) continue;

      for (const s of suffixes) {
        suffixWeights[s] = (suffixWeights[s] || 0) + amount;
      }
    }

    const all = Object.entries(suffixWeights);
    if (all.length === 0) return this._getRandomAdj();

    // Pick based on highest score (or weighted roll if you prefer)
    all.sort((a, b) => b[1] - a[1]);
    return all[0][0];
  }

  _prefixes = [
    // Common
    "Cracked", "Rugged", "Plain", "Rusty", "Splintered", "Bent", "Faded", "Tarnished", "Simple", "Chipped",
    // Uncommon
    "Polished", "Sturdy", "Honed", "Runed", "Ornate", "Spiked", "Silent", "Glinting", "Tempered", "Refined",
    // Rare
    "Enchanted", "Mystic", "Blessed", "Cursed", "Shimmering", "Serrated", "Warded", "Engraved", "Arcane", "Shadowy",
    // Epic
    "Shadowed", "Twisted", "Demonic", "Bloodforged", "Gleaming", "Darkforged", "Phantom", "Hexed", "Voidbound", "Frosted",
    // Legendary
    "Eternal", "Celestial", "Ironbound", "Sunforged", "Hellborn", "Starforged", "Draconic", "Mythwoven", "Emberforged", "Spiritbound",
    // Mythic
    "Primordial", "Godforged", "Ancient", "Titanforged", "Worldsplitter", "Astral", "Runebound", "Netherborn", "Firstborn", "Originbound"
  ];
  _suffixesByStat = {
    Strength: ["Bear", "Bull", "Mountain", "Titan"],
    Agility: ["Fox", "Monkey", "Wind", "Panther"],
    Intellect: ["Sage", "Owl", "Mind", "Archmage"],
    Spirit: ["Whisper", "Tree", "Seer", "Light"],
    Stamina: ["Boar", "Stone", "Endurance", "Oak"]
  };
  _getRandomAdj(): string {
    return this._prefixes[this._getRandomInt(this._prefixes.length)];
  }

  _getRandomItemName(identifier: string) {
    const adjs = this._itemName.get(identifier);
    if (!adjs || adjs.length === 0) {
      console.warn(`No item names found for identifier: ${identifier}`);
      return identifier; // Return the identifier itself as fallback
    }
    return adjs[this._getRandomInt(adjs.length)];
  }

  // generates a number from 0 to max - 1
  _getRandomInt(max: number): number {
    return Math.floor(random() * max);
  }

  maxImages = 2;
  /** Pick a painted icon (id, noun, path) from the pool for an item type. */
  /** Stable index in 0..max-1 for a key (FNV-1a), so a given set piece always looks the same. */
  stableIndex(key: string, max: number): number {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % Math.max(1, max);
  }

  /** The fixed picture for one set's piece of this type: same set + slot, same art, every time. */
  setPieceImage(setId: string, type: string): string {
    return this.getRandomImage(type, this.setPieceIcon(setId, type));
  }

  /** The set's fixed armour type (all its armour pieces share it). */
  setArmorType(setId: string): "Cloth" | "Leather" | "Mail" | "Plate" {
    return ITEM_SETS.find(s => s.id === setId)?.armorType ?? 'Plate';
  }

  /** The fixed icon for a set's piece: armour slots draw from the set's armour type pool. */
  setPieceIcon(setId: string, type: string): ItemIcon | undefined {
    const rand = (m: number) => this.stableIndex(setId + '|' + type, m);
    return ARMOR_SLOTS.includes(type) ? pickArmorIcon(this.setArmorType(setId), type, rand) : pickItemIcon(type, rand);
  }

  /** Set item name: the set name plus the noun of the piece's icon ("Berserker's Rage Breastplate"). */
  setItemNameFor(setName: string, setId: string, type: string, slot: string): string {
    return this.getSetItemName(setName, slot, this.setPieceIcon(setId, type)?.noun);
  }

  /** Icon-type key for a set item already in hand (armour by slot, weapons by weapon type). */
  private setIconType(item: { slot: string; weaponType?: string }): string {
    return item.slot === 'Main Hand' ? (item.weaponType ?? 'Sword') : item.slot === 'Off Hand' ? 'Shield' : item.slot;
  }

  /**
   * Bring an old set item onto its set's armour type, fixed art and icon-noun name.
   * Stats are untouched. Returns true if anything changed.
   */
  fitSetItem(item: any): boolean {
    if (!item?.setId) return false;
    const icon = this.setPieceIcon(item.setId, this.setIconType(item));
    if (!icon) return false;
    let changed = false;
    if (ARMOR_SLOTS.includes(item.slot) && item.armorType !== this.setArmorType(item.setId)) { item.armorType = this.setArmorType(item.setId); changed = true; }
    if (item.imagePath !== icon.path) { item.imagePath = icon.path; changed = true; }
    const name = item.setName ? this.getSetItemName(item.setName, item.slot, icon.noun) : undefined;
    if (name && item.name !== name) { item.name = name; changed = true; }
    return changed;
  }

  /**
   * Make a normal (non-set) item's picture and name agree with its type. Armour keeps its armour
   * type and stats; an icon outside that type's pool is swapped for a stable pick from it. Weapons
   * keep their weapon type. The name's noun becomes the icon's noun. Returns true if changed.
   */
  fitItemArt(item: any): boolean {
    if (!item || item.setId) return false;
    let pool: ItemIcon[] | undefined;
    if (ARMOR_SLOTS.includes(item.slot) && item.armorType) pool = ARMOR_ICON_POOLS[item.armorType as keyof typeof ARMOR_ICON_POOLS]?.[item.slot];
    else if ((item.slot === 'Main Hand' || item.slot === 'Off Hand') && item.weaponType) pool = ITEM_ICON_POOLS[item.weaponType];
    if (!pool?.length) return false;
    const icon = pool.find(i => i.path === item.imagePath) ?? pool[this.stableIndex(item.name + '|' + item.slot, pool.length)];
    let changed = false;
    if (item.imagePath !== icon.path) { item.imagePath = icon.path; changed = true; }
    const m = /^(\S+) (.+) of the (.+)$/.exec(item.name ?? '');
    if (m && m[2].toLowerCase() !== icon.noun.toLowerCase()) { item.name = `${m[1]} ${icon.noun} of the ${m[3]}`; changed = true; }
    return changed;
  }

  /** The fixed picture for a set item already in hand (armour by slot, weapons by weapon type). */
  setPieceImageFor(item: { setId?: string; slot: string; weaponType?: string; type?: string }): string | undefined {
    if (!item.setId) return undefined;
    return this.setPieceImage(item.setId, this.setIconType(item));
  }

  pickIcon(identifier: string) {
    return pickItemIcon(identifier, m => this._getRandomInt(m));
  }

  /** Image path stored on the item: a painted "gen/..." path, or the legacy jpg name when the type has no pool. */
  getRandomImage(identifier: string, icon = this.pickIcon(identifier)) {
    if (icon) return icon.path;
    return `${identifier}_${this._getRandomInt(this.maxImages)+1}.jpg`;
  }

  /**
   * Generate a set item from a specific set
   * Set items have superior stats (2.0x base) with focused stat bonuses
   */
  generateSetItem(
    level: number,
    setId: string,
    setName: string,
    slot: string = 'Chest',
    rarity?: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic"
  ): Item {
    // Ensure slot is defined
    const itemSlot = slot || 'Chest';

    // Determine focused stat based on set
    const focusedStat = this.getSetFocusedStat(setId);

    // Generate base Mythic-quality item but with better stats
    const baseRarity = "Mythic";
    const mythicSkew = this.getRaritySkewPercent(baseRarity); // 85
    const setSkew = this.getSetItemSkewPercent(); // 100

    let item: Item;

    // Generate the appropriate item type
    if (itemSlot === "Main Hand") {
      const weaponStats = this.getSetWeaponStats(level, focusedStat);
      const type = this.mainHandTypes[this.stableIndex(setId + '|Main Hand', this.mainHandTypes.length)];
      item = new Weapon(
        this.setItemNameFor(setName, setId, type, itemSlot),
        itemSlot,
        this.setPieceImage(setId, type),
        weaponStats.minDamage,
        weaponStats.maxDamage,
        weaponStats.attackSpeed,
        weaponStats.maxMinDamage,
        weaponStats.maxMaxDamage,
        weaponStats.maxAttackSpeed,
        type,
        level,
        weaponStats.stats,
        weaponStats.maxStats,
        baseRarity
      );
    } else if (itemSlot === "Off Hand") {
      const type = 'Shield';
      const armorStats = this.getSetShieldStats(level, focusedStat);
      item = new Shield(
        this.setItemNameFor(setName, setId, type, itemSlot),
        itemSlot,
        this.setPieceImage(setId, type),
        armorStats.armor,
        armorStats.maxArmor,
        level,
        armorStats.stats,
        armorStats.maxStats,
        baseRarity
      );
    } else {
      const armorStats = this.getSetArmorStats(level, itemSlot, focusedStat);
      item = new Armor(
        this.setItemNameFor(setName, setId, itemSlot, itemSlot),
        itemSlot,
        this.setPieceImage(setId, itemSlot),
        armorStats.armor,
        armorStats.maxArmor,
        this.setArmorType(setId),
        level,
        armorStats.stats,
        armorStats.maxStats,
        baseRarity
      );
    }

    // Add set properties
    item.setId = setId;
    item.setName = setName;

    return item;
  }

  /**
   * Get focused stat for a set
   */
  private getSetFocusedStat(setId: string): string {
    const focusMap: Record<string, string> = {
      'berserker_rage': 'Strength',
      'guardian_bulwark': 'Stamina',
      'shadow_dance': 'Agility',
      'arcane_ascendance': 'Intellect',
      'zealot_fervor': 'Spirit',
      'storm_weaver': 'Intellect',
      'titan_grip': 'Strength'
    };
    return focusMap[setId] || 'Strength';
  }

  /**
   * Get set item name based on slot
   */
  private getSetItemName(setName: string, slot: string, noun?: string): string {
    const slotNames: Record<string, string> = {
      'Head': 'Helm',
      'Neck': 'Amulet',
      'Shoulders': 'Pauldrons',
      'Back': 'Cloak',
      'Chest': 'Chestplate',
      'Wrists': 'Bracers',
      'Hands': 'Gauntlets',
      'Waist': 'Belt',
      'Legs': 'Legguards',
      'Feet': 'Boots',
      'Finger': 'Ring',
      'Trinket': 'Trinket',
      'Main Hand': 'Blade',
      'Off Hand': 'Bulwark'
    };
    return `${setName} ${noun || slotNames[slot] || slot}`;
  }

  /**
   * Generate weapon stats for set items with focused stat bonus
   */
  private getSetWeaponStats(level: number, focusedStat: string) {
    const setSkew = this.getSetItemSkewPercent(); // 100

    // Damage scaling for set weapons
    const baseDamage = 2 * level;
    const minDamage = Math.round(baseDamage * (1 + setSkew / 100));
    const maxDamage = Math.round(baseDamage * 1.5 * (1 + setSkew / 100));
    const attackSpeed = 1.0; // Fixed for consistency

    // Stats with focused bonus
    const stats: { stat: string, amount: number }[] = [];
    const maxStats: { stat: string, amount: number }[] = [];
    const statNames = ["Strength", "Stamina", "Agility", "Intellect", "Spirit"];

    statNames.forEach(stat => {
      const isFocused = stat === focusedStat;
      const multiplier = isFocused ? 2.0 : 1.0;
      const amount = Math.round(level * (1 + setSkew / 100) * multiplier);
      const maxAmount = Math.round(level * (1 + setSkew / 100) * multiplier);

      stats.push({ stat, amount });
      maxStats.push({ stat, amount: maxAmount });
    });

    return {
      minDamage,
      maxDamage,
      attackSpeed,
      maxMinDamage: Math.round(baseDamage * (1 + (1.5 * setSkew) / 100)),
      maxMaxDamage: Math.round(baseDamage * 1.5 * (1 + (3.0 * setSkew) / 100)),
      maxAttackSpeed: 0.8,
      stats,
      maxStats
    };
  }

  /**
   * Generate shield stats for set items with focused stat bonus
   */
  private getSetShieldStats(level: number, focusedStat: string) {
    const setSkew = this.getSetItemSkewPercent();
    const armor = Math.round(level * 2 * (1 + setSkew / 100));
    const maxArmor = Math.round(level * 2 * (1 + (1.5 * setSkew) / 100));

    const stats: { stat: string, amount: number }[] = [];
    const maxStats: { stat: string, amount: number }[] = [];
    const statNames = ["Strength", "Stamina", "Agility", "Intellect", "Spirit"];

    statNames.forEach(stat => {
      const isFocused = stat === focusedStat;
      const multiplier = isFocused ? 2.0 : 1.0;
      const amount = Math.round(level * (1 + setSkew / 100) * multiplier);
      const maxAmount = Math.round(level * (1 + setSkew / 100) * multiplier);

      stats.push({ stat, amount });
      maxStats.push({ stat, amount: maxAmount });
    });

    return { armor, maxArmor, stats, maxStats };
  }

  /**
   * Generate armor stats for set items with focused stat bonus
   */
  private getSetArmorStats(level: number, slot: string, focusedStat: string) {
    const setSkew = this.getSetItemSkewPercent();
    const armor = Math.round(level * 2 * (1 + setSkew / 100));
    const maxArmor = Math.round(level * 2 * (1 + (1.5 * setSkew) / 100));

    const stats: { stat: string, amount: number }[] = [];
    const maxStats: { stat: string, amount: number }[] = [];
    const statNames = ["Strength", "Stamina", "Agility", "Intellect", "Spirit"];

    statNames.forEach(stat => {
      const isFocused = stat === focusedStat;
      const multiplier = isFocused ? 2.0 : 1.0;
      const amount = Math.round(level * (1 + setSkew / 100) * multiplier);
      const maxAmount = Math.round(level * (1 + setSkew / 100) * multiplier);

      stats.push({ stat, amount });
      maxStats.push({ stat, amount: maxAmount });
    });

    devLog(`[SET ARMOR] Level ${level}, Slot ${slot}, Focused: ${focusedStat}`);
    devLog(`[SET ARMOR] Stats:`, stats);

    return { armor, maxArmor, stats, maxStats };
  }
}
