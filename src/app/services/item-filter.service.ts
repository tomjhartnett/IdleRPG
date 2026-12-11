import { Injectable, Injector } from '@angular/core';
import { devLog } from './dev-log';
import { GameSaveService } from './game-save.service';
import {Armor, Item, Shield, Weapon} from "../models/item.model";

import { WEIGHTS_KEY_SLOT_PREFIX } from './storage-keys';

const WEIGHTS_KEY = 'weights';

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

  private _w: {stat: Stat, weight: number}[] = [];

  /**
   * Weights of the active save slot. GameSaveService (through CombatManagerService) injects this
   * service, so the save service is looked up lazily through the Injector (no constructor cycle) and
   * the active slot is re-checked on every access: switching the save slot switches the weights.
   */
  get _weights(): {stat: Stat, weight: number}[] {
    this.followActiveSlot();
    return this._w;
  }
  set _weights(v: {stat: Stat, weight: number}[]) { this._w = v; }

  private following = false;
  private deleteSub?: { unsubscribe(): void };
  private followActiveSlot(): void {
    if (!this.injector || this.following) return;
    this.following = true;
    try {
      const saves = this.injector.get(GameSaveService, null);
      if (saves && !this.deleteSub) {
        // A deleted character's weights must not outlive it in memory (a new game in the same slot).
        this.deleteSub = saves.slotDeleted$.subscribe(s => { if (s === this.slot) this.loadWeights(); });
      }
      const active = saves?.getActiveSlot();
      if (active !== undefined && active !== this.slot) this.setActiveSlot(active);
    } catch { /* services not ready: keep the current slot */ }
    finally { this.following = false; }
  }

  /** Active save slot; null until a slot is opened (weights then use the legacy global key). */
  private slot: number | null = null;

  constructor(private injector?: Injector) {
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
    this._w = [];
    try {
      const cookies = localStorage.getItem(this.weightsKey());
      if (cookies) {
        const parsed = JSON.parse(cookies);
        if (Array.isArray(parsed)) {
          this._w = parsed
            .filter((w: any) => w && typeof w.stat === "string" && typeof w.weight === "number" && isFinite(w.weight))
            .map((w: {stat: string, weight: number}) => ({stat: w.stat as Stat, weight: w.weight}));
        }
      }
    } catch (e) {
      console.warn("Ignoring corrupt item filter weights:", e);
      this._w = [];
    }
    for(let key of Object.keys(Stat)) {
      if(!this._w.map(w => w.stat).includes(Stat[key as keyof typeof Stat])) {
        this._w.push({stat: Stat[key as keyof typeof Stat], weight: 1});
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
    this.followActiveSlot();
    this._w = weights;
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
    devLog(`Upgraded set item ${setItem.name} from level ${oldLevel} to ${newItem.level}`);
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
