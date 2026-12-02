import { Injectable } from '@angular/core';
import {Armor, Item, Shield, Weapon} from "../models/item.model";

const WEIGHTS_KEY = 'weights';
const WEIGHTS_KEY_SLOT_PREFIX = 'idleRpg_weights_';

@Injectable({
  providedIn: 'root'
})
export class ItemFilterService {

  // On by default: with either off, every drop waits for a click and the idle loop stops.
  // A saved preference (settings.itemFilter) still overrides these.
  _isFiltering = true;
  get isFiltering() {
    return this._isFiltering;
  }
  _isAutoEquiping = true;
  get isAutoEquiping() {
    return this._isAutoEquiping;
  }
  _autoUpgradeSetItems = true; // Default to true - always upgrade set items
  get autoUpgradeSetItems() {
    return this._autoUpgradeSetItems;
  }

  _weights: {stat: Stat, weight: number}[] = [];

  /** Active save slot; null until a slot is opened (weights then use the legacy global key). */
  private slot: number | null = null;

  constructor() {
    this.loadWeights();
    this.loadSettings();
  }

  /** Slot-scoped weights key (same slot suffix style as idleRpg_save_<slot>). */
  private weightsKey(): string {
    return this.slot === null ? WEIGHTS_KEY : `${WEIGHTS_KEY_SLOT_PREFIX}${this.slot}`;
  }

  /**
   * Switches to a save slot's weights. A slot with no weights of its own copies the legacy global
   * 'weights' value on first load (the global key stays so other slots can copy it too).
   */
  setActiveSlot(slot: number | null): void {
    this.slot = slot;
    if (slot !== null && localStorage.getItem(this.weightsKey()) === null) {
      const legacy = localStorage.getItem(WEIGHTS_KEY);
      if (legacy !== null) localStorage.setItem(this.weightsKey(), legacy);
    }
    this.loadWeights();
  }

  private loadWeights(): void {
    this._weights = [];
    try {
      const cookies = localStorage.getItem(this.weightsKey());
      if (cookies) {
        const parsed = JSON.parse(cookies);
        if (Array.isArray(parsed)) {
          this._weights = parsed
            .filter((w: any) => w && typeof w.stat === "string" && typeof w.weight === "number" && isFinite(w.weight))
            .map((w: {stat: string, weight: number}) => ({stat: w.stat as Stat, weight: w.weight}));
        }
      }
    } catch (e) {
      console.warn("Ignoring corrupt item filter weights:", e);
      this._weights = [];
    }
    for(let key of Object.keys(Stat)) {
      if(!this._weights.map(w => w.stat).includes(Stat[key as keyof typeof Stat])) {
        this._weights.push({stat: Stat[key as keyof typeof Stat], weight: 1});
      }
    }
  }

  private loadSettings(): void {
    // Load saved auto-equip state from settings
    const settingsJson = localStorage.getItem('idleRpg_settings');
    if (settingsJson) {
      try {
        const settings = JSON.parse(settingsJson);
        if (settings.itemFilter?.onlyUpgrades !== undefined) {
          this._isAutoEquiping = settings.itemFilter.onlyUpgrades;
        }
        if (settings.itemFilter?.isFiltering !== undefined) {
          this._isFiltering = settings.itemFilter.isFiltering;
        }
        if (settings.itemFilter?.autoUpgradeSetItems !== undefined) {
          this._autoUpgradeSetItems = settings.itemFilter.autoUpgradeSetItems;
        }
      } catch (e) {
        console.error('Failed to load item filter settings:', e);
      }
    }
  }

  setFiltering(isFiltering: boolean) {
    this._isFiltering = isFiltering;
  }

  setWeights(weights: {stat: Stat, weight: number}[]) {
    this._weights = weights;
    localStorage.setItem(this.weightsKey(), JSON.stringify(weights));
  }

  setAutoEquip(isAutoEquiping: boolean) {
    this._isAutoEquiping = isAutoEquiping;
  }

  setAutoUpgradeSetItems(autoUpgrade: boolean) {
    this._autoUpgradeSetItems = autoUpgrade;
  }

  scoreItem(item: Item): number {
    let totalScore = 0;
    for(let weight of this._weights) {
      switch (weight.stat) {
        case Stat.Strength: totalScore += item.strength * weight.weight; break;
        case Stat.Stamina: totalScore += item.stamina * weight.weight; break;
        case Stat.Agility: totalScore += item.agility * weight.weight; break;
        case Stat.Intellect: totalScore += item.intellect * weight.weight; break;
        case Stat.Spirit: totalScore += item.spirit * weight.weight; break;
        case Stat.Armor: if(item instanceof Armor || item instanceof Shield) totalScore += item.armor * weight.weight; break;
        case Stat.MinDmg: if(item instanceof Weapon) totalScore += item.minDamage * weight.weight; break;
        case Stat.MaxDmg: if(item instanceof Weapon) totalScore += item.maxDamage * weight.weight; break;
        case Stat.AttSpd: if(item instanceof Weapon) totalScore += (item.attackSpeed > 0 ? 1 / item.attackSpeed : 0) * weight.weight; break; // lower attackSpeed = faster = better
      }
    }
    item.lastUpdatedWeight = totalScore;
    return totalScore;
  }

  /**
   * Check if newItem can upgrade a set item in equipped inventory
   * Returns the set item to upgrade, or null if no upgrade possible
   */
  canUpgradeSetItem(newItem: Item, equippedItems: Map<string, Item>): Item | null {
    const equippedInSlot = equippedItems.get(newItem.slot);

    // Check if equipped item is a set item and new item is higher level
    if (equippedInSlot?.setId &&
        newItem.level > equippedInSlot.level &&
        newItem.slot === equippedInSlot.slot &&
        newItem.rarity === equippedInSlot.rarity) {
      return equippedInSlot;
    }

    return null;
  }

  /**
   * Upgrade a set item with stats from a higher level item
   * Destroys newItem and transfers its level to setItem
   */
  upgradeSetItem(setItem: Item, newItem: Item): void {
    if (!setItem.setId) {
      console.error('Cannot upgrade non-set item');
      return;
    }

    if (newItem.level <= setItem.level) {
      console.error('New item must be higher level');
      return;
    }

    if (newItem.slot !== setItem.slot) {
      console.error('Items must be same slot');
      return;
    }

    if (newItem.rarity !== setItem.rarity) {
      console.error('Items must be same rarity');
      return;
    }

    // Update stats to match new level (scale existing stats proportionally)
    const oldLevel = setItem.level;
    const levelRatio = newItem.level / oldLevel;
    setItem.stats = setItem.stats.map(stat => ({
      stat: stat.stat,
      amount: Math.round(stat.amount * levelRatio)
    }));

    // Update max stats similarly
    setItem.maxStats = setItem.maxStats.map(stat => ({
      stat: stat.stat,
      amount: Math.round(stat.amount * levelRatio)
    }));

    setItem.level = newItem.level;
    console.log(`Upgraded set item ${setItem.name} from level ${oldLevel} to ${newItem.level}`);
  }
}

export enum Stat {
  Strength = "Strength",
  Stamina = "Stamina",
  Agility = "Agility",
  Intellect = "Intellect",
  Spirit = "Spirit",
  Armor = "Armor",
  MinDmg = "MinDmg",
  MaxDmg = "MaxDmg",
  AttSpd = "AttSpd"
}
