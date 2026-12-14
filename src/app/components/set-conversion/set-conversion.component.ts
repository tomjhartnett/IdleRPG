import { trackById, trackByValue, trackByIndex, stableList } from '../track-by';
import { Component, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck, OnDestroy, OnInit } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import { assetUrl } from '../../data/art';
import { PlayerManagementService } from '../../services/player-management.service';
import { ItemGeneratorService } from '../../services/item-generator.service';
import { ITEM_SETS, ItemSet, masteryMultiplier } from '../../models/item-set.model';
import { SetMasteryService } from '../../services/set-mastery.service';
import { Item } from '../../models/item.model';
import { getSetItem, addOrUpgradeSetItem, swapSetItem, SET_ROLL_COST, listUnownedSetPieces, UnownedSetPiece, chooseSetRoll, makePieceAncient } from '../../models/set-vault.model';
import { random } from '../../utils/rng';

@Component({
    selector: 'app-set-conversion',
    templateUrl: './set-conversion.component.html',
    styleUrls: ['./set-conversion.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class SetConversionComponent implements OnInit, OnDestroy, DoCheck {
  readonly trackById = trackById;
  readonly trackByValue = trackByValue;
  readonly trackByIndex = trackByIndex;
  availableSets: ItemSet[] = ITEM_SETS;
  slots = ['Head', 'Neck', 'Shoulders', 'Back', 'Chest', 'Wrists', 'Hands', 'Waist', 'Legs', 'Feet', 'Finger', 'Trinket', 'Main Hand', 'Off Hand'];

  constructor(
    public playerService: PlayerManagementService,
    private itemGenerator: ItemGeneratorService,
    private mastery: SetMasteryService,
    private cdr: ChangeDetectorRef
  ) { }

  private lastSignature = '';
  private refreshSub?: Subscription;

  /**
   * Tokens, the vault, worn gear and set mastery are changed by services with no stream (boss drops,
   * loot upgrades, the inventory), so a 250 ms timer and ngDoCheck compare a signature of what the
   * template shows and redraw when it moves. Click actions here mark the view through the event.
   */
  ngOnInit(): void {
    this.refreshSub = interval(250).subscribe(() => this.refreshIfChanged(true));
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
    if (this.highlightTimer) clearTimeout(this.highlightTimer);
  }

  ngDoCheck(): void {
    this.refreshIfChanged(false);
  }

  private refreshIfChanged(redrawNow: boolean): void {
    const parts: string[] = [String(this.playerService.setTokens)];
    const sets = this.playerService.setVault?.sets ?? {};
    for (const setId of Object.keys(sets)) {
      for (const slot of Object.keys(sets[setId])) {
        const it = sets[setId][slot] as Item | null | undefined;
        if (it) parts.push(`${setId}:${slot}:${it.name}:${it.level}`);
      }
    }
    this.playerService.player?.inventorySet?.slots?.forEach((item, slot) => parts.push(`${slot}=${item?.name}:${item?.level}:${item?.setId}`));
    for (const set of this.availableSets) {
      const m = this.mastery?.get?.(set.id);
      if (m) parts.push(`m${set.id}:${m.level}:${m.xp}`);
    }
    const sig = parts.join(',');
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      if (redrawNow) this.cdr.detectChanges(); else this.cdr.markForCheck();
    }
  }

  /** Page tab: the collection or the Set Item Vault (swap workflow). */
  private _tab: 'collection' | 'vault' = 'collection';
  get tab(): 'collection' | 'vault' { return this._tab; }
  set tab(v: 'collection' | 'vault') { this._tab = v; this.cdr.markForCheck(); }
  /** Set ids whose tiles are open; the rest show only their header. */
  private expanded = new Set<string>();
  readonly dropHint = 'Drops from set bosses (every 25 levels) or roll for it';

  isExpanded(setId: string): boolean { return this.expanded.has(setId); }
  toggleSet(setId: string): void {
    if (!this.expanded.delete(setId)) this.expanded.add(setId);
    this.cdr.markForCheck();
  }

  expandAll(): void { this.availableSets.forEach(s => this.expanded.add(s.id)); this.cdr.markForCheck(); }
  collapseAll(): void { this.expanded.clear(); this.cdr.markForCheck(); }

  /** First bonus tier not yet active for the set, or null when all are on. */
  nextBonus(setId: string): { description: string; isActive: boolean; pieces: number } | null {
    return this.getSetBonusInfo(setId).find(b => !b.isActive) ?? null;
  }

  /** Tokens still needed for a roll (0 when affordable). */
  get rollShortfall(): number { return Math.max(0, this.rollCost - this.setTokens); }

  /** Set card briefly highlighted after Show in set. */
  highlightedSetId: string | null = null;
  private highlightTimer: ReturnType<typeof setTimeout> | null = null;

  /** Open the rolled set, scroll to it and highlight it for about 1.5 s. */
  jumpToSet(setId: string): void {
    this.expanded.add(setId);
    this.highlightedSetId = setId;
    if (this.highlightTimer) clearTimeout(this.highlightTimer);
    this.highlightTimer = setTimeout(() => { this.highlightedSetId = null; this.highlightTimer = null; this.cdr.markForCheck(); }, 1500);
    this.cdr.markForCheck();
    setTimeout(() => document.getElementById('set-' + setId)?.scrollIntoView({ block: 'start' }));
  }

  get masteryUnlocked(): boolean { return this.mastery.unlocked; }
  get masteryUnlockLevel(): number { return this.mastery.unlockLevel; }

  get setTokens(): number {
    return this.playerService.setTokens;
  }

  getSets(): ItemSet[] {
    return this.availableSets;
  }

  /**
   * Check if player has a specific set piece in vault
   */
  hasSetPiece(setId: string, slot: string): boolean {
    const item = getSetItem(this.playerService.setVault, setId, slot);
    return item !== null;
  }

  /**
   * Check if a set piece is currently equipped
   */
  isEquipped(setId: string, slot: string): boolean {
    const equipped = this.playerService.player.inventorySet.slots.get(slot);
    return equipped?.setId === setId && equipped?.slot === slot;
  }

  /**
   * Get the set item from vault (for display)
   */
  getSetPieceItem(setId: string, slot: string): Item | null {
    return getSetItem(this.playerService.setVault, setId, slot);
  }

  /**
   * Get the set item from equipped or vault (for tooltip - prefer equipped to show accurate stats)
   */
  getSetPieceForTooltip(setId: string, slot: string): Item | undefined {
    // First check if this exact set piece is equipped
    const equippedItem = this.playerService.player.inventorySet.slots.get(slot);
    if (equippedItem && equippedItem.setId === setId) {
      return equippedItem;
    }

    // Otherwise get from vault
    const item = getSetItem(this.playerService.setVault, setId, slot);
    return item || undefined;
  }

  /**
   * Get currently equipped item in a slot
   */
  getEquippedItem(slot: string): Item | null {
    return this.playerService.player.inventorySet.slots.get(slot) || null;
  }

  /**
   * Count how many pieces of a set are collected (in vault)
   */
  getCollectedPiecesCount(setId: string): number {
    let count = 0;
    for (const slot of this.slots) {
      if (this.hasSetPiece(setId, slot)) {
        count++;
      }
    }
    return count;
  }

  /**
   * Check if all 6 pieces of a set are collected
   */
  isSetComplete(setId: string): boolean {
    const set = this.availableSets.find(s => s.id === setId);
    if (!set) return false;

    return set.slots.every(slot => this.hasSetPiece(setId, slot));
  }

  /**
   * Count total number of complete sets (all 6 pieces)
   */
  getCompleteSetsCount(): number {
    return this.availableSets.filter(set => this.isSetComplete(set.id)).length;
  }

  /**
   * Check if player has all sets complete
   */
  hasAllSets(): boolean {
    return this.getCompleteSetsCount() >= this.availableSets.length;
  }

  /** Token cost of one roll (single constant in set-vault.model). */
  readonly rollCost = SET_ROLL_COST;
  /** What the last roll produced, shown as a result line. */
  private _lastRoll: { setId: string; name: string; setName: string; slot: string; imagePath: string; ancient: boolean } | null = null;
  get lastRoll(): { setId: string; name: string; setName: string; slot: string; imagePath: string; ancient: boolean } | null { return this._lastRoll; }
  set lastRoll(v: { setId: string; name: string; setName: string; slot: string; imagePath: string; ancient: boolean } | null) { this._lastRoll = v; this.cdr.markForCheck(); }

  /** Set pieces the player does not own yet (vault or worn). */
  getUnownedPieces(): UnownedSetPiece[] {
    return listUnownedSetPieces(this.playerService.setVault, this.playerService.player.inventorySet.slots, this.availableSets);
  }

  get piecesLeft(): number {
    return this.getUnownedPieces().length;
  }

  canRoll(): boolean {
    return this.setTokens >= this.rollCost && chooseSetRoll(this.playerService.setVault, this.playerService.player.inventorySet.slots, this.availableSets, random, this.mastery.unlocked) !== null;
  }

  /**
   * Roll a random unowned set piece for the token cost. Made the same way as a boss drop:
   * generateSetItem at the player's level, then added to the vault.
   */
  rollPiece(): Item | null {
    if (!this.canRoll()) return null;
    const roll = chooseSetRoll(this.playerService.setVault, this.playerService.player.inventorySet.slots, this.availableSets, random, this.mastery.unlocked);
    if (!roll) return null;
    const pick = roll;
    const set = this.availableSets.find(s => s.id === pick.setId);
    if (!set) return null;
    if (!this.playerService.spendSetTokens(this.rollCost)) return null;

    if (roll.kind === 'ancient') {
      const slots = this.playerService.player.inventorySet.slots;
      makePieceAncient(this.playerService.setVault, slots, set.id, pick.slot);
      this.playerService.updateAllBonuses();
      const owned = (slots.get(pick.slot)?.setId === set.id ? slots.get(pick.slot) : getSetItem(this.playerService.setVault, set.id, pick.slot))!;
      this.lastRoll = { setId: set.id, name: owned.name, setName: set.name, slot: pick.slot, imagePath: assetUrl(owned.imagePath), ancient: true };
      return owned;
    }
    const item = this.itemGenerator.generateSetItem(
      this.playerService.player.level, set.id, set.name, pick.slot, set.tier
    );
    addOrUpgradeSetItem(this.playerService.setVault, item);
    this.lastRoll = { setId: set.id, name: item.name, setName: set.name, slot: pick.slot, imagePath: assetUrl(item.imagePath), ancient: false };
    return item;
  }

  /** Mastery display data for a set: level, xp bar fill (0-100), and the bonus percent. */
  getMastery(setId: string): { level: number; xp: number; needed: number; pct: number; bonusPct: number } {
    const m = this.mastery.get(setId);
    return { ...m, pct: Math.min(100, (m.xp / m.needed) * 100), bonusPct: Math.round((masteryMultiplier(m.level) - 1) * 100) };
  }

  /**
   * Equip a set piece from vault (swap with current)
   */
  equipPiece(setId: string, slot: string): void {
    const equipped = this.getEquippedItem(slot);

    // Swap returns the item to equip
    const itemToEquip = swapSetItem(this.playerService.setVault, setId, slot, equipped);
    if (itemToEquip) {
      this.playerService.player.inventorySet.addItem(itemToEquip);
      this.playerService.updateAllBonuses();
      this.cdr.markForCheck();
    }
  }

  /**
   * Get set bonuses description
   */
  getSetBonusDescription(setId: string): string[] {
    const set = this.availableSets.find(s => s.id === setId);
    if (!set) return [];

    return set.bonuses.map(bonus => {
      const modDesc = bonus.modifiers.map(mod => mod.description).join(', ');
      return `${bonus.pieces}-piece: ${modDesc}`;
    });
  }

  /**
   * Get set bonus info with active status
   */
  getSetBonusInfo(setId: string): Array<{description: string, isActive: boolean, pieces: number}> {
    const next = this.computeSetBonusInfo(setId);
    const stable = stableList(this.bonusInfoCache.get(setId), next);
    this.bonusInfoCache.set(setId, stable);
    return stable;
  }

  private bonusInfoCache = new Map<string, Array<{description: string, isActive: boolean, pieces: number}>>();

  private computeSetBonusInfo(setId: string): Array<{description: string, isActive: boolean, pieces: number}> {
    const set = this.availableSets.find(s => s.id === setId);
    if (!set) return [];

    const equippedCount = this.getEquippedPiecesCount(setId);

    return set.bonuses.map(bonus => {
      const modDesc = bonus.modifiers.map(mod => mod.description).join(', ');
      return {
        description: `${bonus.pieces}-piece: ${modDesc}`,
        isActive: equippedCount >= bonus.pieces,
        pieces: bonus.pieces
      };
    });
  }

  /**
   * Get count of equipped pieces for a set
   */
  getEquippedPiecesCount(setId: string): number {
    let count = 0;
    this.playerService.player.inventorySet.slots.forEach(item => {
      if (item?.setId === setId) {
        count++;
      }
    });
    return count;
  }

  /**
   * Get list of vault/equipped pieces for a set across all slots
   */
  getPiecesForSet(setId: string): Array<{slot: string, item: Item | null}> {
    const result: Array<{slot: string, item: Item | null}> = [];
    for (const slot of this.slots) {
      const equipped = this.getEquippedItem(slot);
      const vault = getSetItem(this.playerService.setVault, setId, slot);
      result.push({ slot, item: equipped && equipped.setId === setId ? equipped : (vault || null) });
    }
    return result;
  }
}
