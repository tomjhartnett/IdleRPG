import { trackByName, stableList } from '../track-by';
import { Component, Optional, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck, OnDestroy, OnInit } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import {Armor, Item, Shield, Weapon} from "../../models/item.model";
import {PlayerManagementService} from "../../services/player-management.service";
import { AudioService } from '../../services/audio.service';
import {PrestigeService} from "../../services/prestige.service";
import {reinforceCost} from "../../engine/economy";

export interface SmithPreview {
  cost: number; bulk10Cost: number; reason1: string; reason10: string;
  affordable10: number; affordableMax: number;
  dpsIncrease: number; ehpIncrease: number;
}

@Component({
    selector: 'app-smithing',
    templateUrl: './smithing.component.html',
    styleUrls: ['./smithing.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class SmithingComponent implements OnInit, OnDestroy, DoCheck {
  readonly trackByName = trackByName;
  /**
   * The selected SLOT, not the item object: set pieces are re-made on level-up and auto-equip
   * swaps gear, so a remembered object goes stale and upgrades spent gold on an unequipped copy.
   */
  private _selectedSlot?: string;
  get selectedSlot(): string | undefined { return this._selectedSlot; }
  set selectedSlot(v: string | undefined) { this._selectedSlot = v; this.cdr?.markForCheck(); }

  get selectedItem(): Item | undefined {
    return this.selectedSlot ? this.playerService.playerSet.slots.get(this.selectedSlot) : undefined;
  }
  private previewKey: unknown[] = [];
  private previewCache?: SmithPreview;

  /**
   * Everything the upgrade panel shows, computed once per selection / gold / stat change instead
   * of once per template call (the combat loop runs change detection every 100ms).
   */
  get preview(): SmithPreview | undefined {
    const item = this.selectedItem;
    if (!item) { this.previewCache = undefined; this.previewKey = []; return undefined; }
    const p = this.playerService.player;
    const it = item as any;
    // Every player stat the DPS/EHP preview (or a bonus feeding it) can read, plus the item's raw fields.
    const key = [item, item.reinforceLevel || 0, this.gold, this.prestige.smithCostMultiplier, item.level,
      it._armor, it._minDamage, it._maxDamage, it._attackSpeed, item.stats?.map(s => s.amount).join(','),
      p?.level, p?.strength, p?.stamina, p?.agility, p?.intellect, p?.spirit, p?.percentDmgUp, p?.totalArmor,
      p?.maxHp, p?.critChance, p?.dodgeChance, p?.DR, p?.EHP];
    if (this.previewCache && key.length === this.previewKey.length && key.every((v, i) => v === this.previewKey[i])) {
      return this.previewCache;
    }
    this.previewKey = key;
    this.previewCache = {
      cost: this.getUpgradeCost(item),
      bulk10Cost: this.getBulkCost(item, 10),
      reason1: this.disabledReason(item, 1),
      reason10: this.disabledReason(item, 10),
      affordable10: this.affordableLevels(item, 10),
      affordableMax: this.affordableLevels(item),
      dpsIncrease: this.getDpsIncrease(item),
      ehpIncrease: this.getEhpIncrease(item),
    };
    return this.previewCache;
  }

  slotOrder = ["Head", "Neck", "Shoulders", "Back", "Chest", "Wrists", "Hands", "Waist", "Legs", "Feet", "Finger", "Trinket", "Main Hand", "Off Hand"];

  get gold(): number {
    return this.playerService.gold;
  }

  get slotRows(): (Item | undefined)[][] {
    const allItems = this.slotOrder.map(slot => this.playerService.playerSet.slots.get(slot));
    while (allItems.length < 14) allItems.push(undefined);
    return [allItems.slice(0, 7), allItems.slice(7, 14)];
  }

  constructor(public playerService: PlayerManagementService, private prestige: PrestigeService, @Optional() private audio?: AudioService, private cdr?: ChangeDetectorRef) {}

  private lastSignature = '';
  private refreshSub?: Subscription;

  /**
   * Gold, inventory and equipment have no stream here, so a short timer (and ngDoCheck) compares a
   * signature of what the panel shows (gold, every slot's piece and +N, the cached preview, which holds the
   * x10 reason line) and redraws only when it moves.
   */
  ngOnInit(): void {
    this.refreshSub = interval(250).subscribe(() => this.refreshIfChanged(true));
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
    if (this.feedbackTimer) clearTimeout(this.feedbackTimer);
  }

  ngDoCheck(): void {
    this.refreshIfChanged(false);
  }

  private refreshIfChanged(redrawNow: boolean): void {
    const slots = this.slotOrder.map(slot => {
      const i = this.playerService.playerSet.slots.get(slot);
      return i ? i.name + ':' + (i.reinforceLevel || 0) + ':' + i.level : '-';
    }).join(',');
    const pv = this.preview;
    const sig = [this.gold, this.selectedSlot, slots, pv ? [pv.cost, pv.bulk10Cost, pv.reason1, pv.reason10,
      pv.affordable10, pv.affordableMax, pv.dpsIncrease, pv.ehpIncrease].join(':') : ''].join('|');
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      if (redrawNow) this.cdr?.detectChanges(); else this.cdr?.markForCheck();
    }
  }


  /**
   * slotRows builds fresh arrays on every change-detection pass (the combat loop runs one every
   * 100ms). Tracking rows and slots by position keeps the DOM stable, so slots stop flickering
   * and clicks land.
   */
  trackByIndex(index: number, _item?: unknown): number {
    return index;
  }

  selectItem(item: Item) {
    this.selectedSlot = item.slot;
  }

  /**
   * The level smithing is priced at. Set pieces scale with the player and keep their +N, so
   * pricing them at their current (post-rebirth) level would let you smith a level-1 copy
   * cheaply and carry the +N up. Price at the highest level the piece has reached instead.
   */
  pricedItem(item: Item): { level: number } {
    const vaulted = item.setId ? this.playerService.setVault?.sets?.[item.setId]?.[item.slot] : undefined;
    return { level: Math.max(item.level || 1, vaulted?.level || 0) };
  }

  getUpgradeCost(item: Item): number {
    return reinforceCost(this.pricedItem(item), item.reinforceLevel || 0, this.prestige.smithCostMultiplier);
  }

  /** Cost of the next `count` levels in a row (each level costs more than the last). */
  getBulkCost(item: Item, count: number): number {
    let total = 0;
    const mult = this.prestige.smithCostMultiplier;
    const start = item.reinforceLevel || 0;
    for (let i = 0; i < count; i++) {
      total += reinforceCost(this.pricedItem(item), start + i, mult);
    }
    return total;
  }

  /** How many levels the current gold can buy, up to `limit`. */
  affordableLevels(item: Item, limit: number = 1000): number {
    let gold = this.gold;
    let n = 0;
    const mult = this.prestige.smithCostMultiplier;
    const start = item.reinforceLevel || 0;
    while (n < limit) {
      const cost = reinforceCost(this.pricedItem(item), start + n, mult);
      if (gold < cost) break;
      gold -= cost;
      n++;
    }
    return n;
  }

  /** Buy up to `count` levels (or as many as affordable when count is 'max'). Returns levels bought. */
  upgradeSelectedItemBy(count: number | 'max'): number {
    const item = this.selectedItem;
    if (!item) return 0;
    const n = count === 'max' ? this.affordableLevels(item) : Math.min(count, this.affordableLevels(item, count));
    if (n <= 0) return 0;
    const cost = this.getBulkCost(item, n);
    this.playerService.gold = Math.max(0, Math.round(this.playerService.gold - cost));
    item.reinforceLevel = (item.reinforceLevel || 0) + n;
    this.playerService.notifyReinforced(item.reinforceLevel);
    return n;
  }

  private boostCache: { name: string; amount: number }[] = [];

  getBoostedStats(item: Item): { name: string; amount: number }[] {
    this.boostCache = stableList(this.boostCache, this.computeBoostedStats(item));
    return this.boostCache;
  }

  private computeBoostedStats(item: Item): { name: string; amount: number }[] {
    const currentMult = item.reinforceMultiplier;
    const nextMult = 1 + 0.1 * ((item.reinforceLevel || 0) + 1);
    const boostFactor = 0.1; // 10% boost per upgrade
    const boosts: { name: string; amount: number }[] = [];

    // Stat bonuses (simulate using next multiplier - current)
    for (const stat of item.stats) {
      const base = stat.amount;
      const current = base * currentMult;
      const next = base * nextMult;
      boosts.push({
        name: stat.stat,
        amount: Math.ceil(next - current)
      });
    }

    // Armor bonus
    if (item instanceof Armor || item instanceof Shield) {
      boosts.push({
        name: 'Armor',
        amount: Math.ceil(item.armor / item.reinforceMultiplier * boostFactor)
      });
    }

    // Weapon bonuses
    if (item instanceof Weapon) {
      const minBoost = Math.ceil(item.minDamage / item.reinforceMultiplier * boostFactor);
      const maxBoost = Math.ceil(item.maxDamage / item.reinforceMultiplier * boostFactor);
      const speedBoost = parseFloat(((item.attackSpeed / item.reinforceMultiplier) * boostFactor).toFixed(2));

      boosts.push({ name: 'Min Dmg', amount: minBoost });
      boosts.push({ name: 'Max Dmg', amount: maxBoost });
      boosts.push({ name: 'Atk Spd', amount: speedBoost });
    }

    return boosts;
  }

  getDpsIncrease(item: Item): number {
    if (!(item instanceof Weapon)) return 0;

    const reinforce = item.reinforceLevel || 0;
    const currMult = 1 + (0.1 * reinforce);
    const nextMult = 1 + (0.1 * (reinforce + 1));
    const player = this.playerService.player;

    // Strength bonus from the item's own stat at +1
    const baseStrength = item.stats.find(s => s.stat === 'Strength')?.amount || 0;
    const currentStrengthBonus = baseStrength * currMult;
    const nextStrengthBonus = baseStrength * nextMult;
    const extraStrength = Math.ceil(nextStrengthBonus - currentStrengthBonus);

    const currentStrength = player.strength;
    const nextStrength = currentStrength + extraStrength;
    const currDmgMult = 1 + (player.percentDmgUp / 100);
    const dmgMult = 1 + ((nextStrength / 10) / 100);

    const baseMin = Math.floor(item.minDamage * currDmgMult);
    const baseMax = Math.ceil(item.maxDamage * currDmgMult);
    const baseSpd = item.attackSpeed;
    const currDps = (baseMin + baseMax) / baseSpd;

    const nextMin = Math.floor(Math.ceil(item._minDamage * nextMult) * dmgMult);
    const nextMax = Math.ceil(Math.ceil(item._maxDamage * nextMult) * dmgMult);
    const nextSpd = parseFloat((item._attackSpeed / nextMult).toFixed(2));
    const nextDps = (nextMin + nextMax) / nextSpd;

    return parseFloat((nextDps - currDps).toFixed(2));
  }

  getEhpIncrease(item: Item): number {

    const player = this.playerService.player;
    let newTotalArmor = player.totalArmor;
    if (item instanceof Armor || item instanceof Shield) {
      const oldArmor = item._armor * item.reinforceMultiplier;
      const newArmor = item._armor * (1 + 0.1 * ((item.reinforceLevel || 0) + 1));

      const baseArmor = player.totalArmor - oldArmor;
      newTotalArmor = baseArmor + newArmor;
    }

    const hp = player.maxHp;
    const dodge = player.dodgeChance / 100;
    const oldDr = player.DR;
    const newDr = Math.min(0.9, newTotalArmor / (newTotalArmor + 400 + (100 * player.level)));

    const oldEhp = Math.round(hp / (1 - oldDr) / (1 - dodge));
    const newEhp = Math.round(hp / (1 - newDr) / (1 - dodge));

    return newEhp - oldEhp;
  }


  upgradeSelectedItem(): void {
    if (!this.selectedItem) return;
    this.upgradeSelectedItemBy(1);
  }

  // Feedback line for the last upgrade (Q-13: toast-level feedback for buys).
  private _feedback = '';
  get feedback(): string { return this._feedback; }
  set feedback(v: string) { this._feedback = v; this.cdr?.markForCheck(); }
  private feedbackTimer?: ReturnType<typeof setTimeout>;

  // Buy levels and report what happened in the feedback line.
  buy(count: number | 'max'): void {
    const item = this.selectedItem;
    if (!item) return;
    const n = this.upgradeSelectedItemBy(count);
    if (n > 0) {
      this.audio?.cue('purchase');
      this.feedback = `${item.name} upgraded to +${item.reinforceLevel} (${n} ${n === 1 ? 'level' : 'levels'}).`;
    } else {
      this.feedback = `Not enough gold to upgrade ${item.name}.`;
    }
    if (this.feedbackTimer) clearTimeout(this.feedbackTimer);
    this.feedbackTimer = setTimeout(() => this.feedback = '', 4000);
  }

  // Why a button is disabled, or empty when it is not.
  disabledReason(item: Item, count: number): string {
    const need = this.getBulkCost(item, count);
    if (this.affordableLevels(item, count) >= count) return '';
    return `Need ${Math.ceil(need - this.gold)} more gold`;
  }

  slotLabel(slot: string, item?: Item): string {
    return item ? `${slot}: ${item.name}, +${item.reinforceLevel || 0}` : `${slot}: empty`;
  }
}
