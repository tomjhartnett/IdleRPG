import { trackByIndex, trackByValue, stableList } from '../track-by';
import { Component, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck, OnDestroy, OnInit } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import { PlayerManagementService } from '../../services/player-management.service';
import { RelicManagerService } from '../../services/relic-manager.service';
import { Item } from '../../models/item.model';
import { SetVault, getSetItem, getSetItems, swapSetItem, addOrUpgradeSetItem } from '../../models/set-vault.model';
import { ITEM_SETS, ItemSet, getActiveSetBonuses } from '../../models/item-set.model';

@Component({
    selector: 'app-loadout-manager',
    templateUrl: './loadout-manager.component.html',
    styleUrls: ['./loadout-manager.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class LoadoutManagerComponent implements OnInit, OnDestroy, DoCheck {
  readonly trackByIndex = trackByIndex;
  readonly trackByValue = trackByValue;
  slots = ['Head', 'Neck', 'Shoulders', 'Back', 'Chest', 'Wrists', 'Hands', 'Waist', 'Legs', 'Feet', 'Finger', 'Trinket', 'Main Hand', 'Off Hand'];
  availableSets: ItemSet[] = ITEM_SETS;
  Math = Math; // Expose Math for template
  /** Feedback line after a swap. */
  private _swapMessage = "";
  get swapMessage(): string { return this._swapMessage; }
  set swapMessage(v: string) { this._swapMessage = v; this.cdr.markForCheck(); }
  /** Sort vaulted pieces per slot by level (true) or by set name (false). */
  private _sortByLevel = false;
  get sortByLevel(): boolean { return this._sortByLevel; }
  set sortByLevel(v: boolean) { this._sortByLevel = v; this.cdr.markForCheck(); }

  private lastSignature = '';
  private refreshSub?: Subscription;

  /**
   * The vault and equipped slots are mutated by services (loot upgrades vaulted pieces, equip changes
   * from the inventory) with no stream, so a 250 ms timer and ngDoCheck compare a signature of what
   * the template shows and redraw when it moves.
   */
  ngOnInit(): void {
    this.refreshSub = interval(250).subscribe(() => this.refreshIfChanged(true));
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
  }

  ngDoCheck(): void {
    this.refreshIfChanged(false);
  }

  private refreshIfChanged(redrawNow: boolean): void {
    const parts: string[] = [];
    const sets = this.vault?.sets ?? {};
    for (const setId of Object.keys(sets)) {
      for (const slot of Object.keys(sets[setId])) {
        const it = sets[setId][slot] as Item | null | undefined;
        parts.push(`${setId}:${slot}:${it?.name}:${it?.level}`);
      }
    }
    const equipped: string[] = [];
    this.playerService.player?.inventorySet?.slots?.forEach((item, slot) => equipped.push(`${slot}=${item?.name}:${item?.level}:${item?.setId}`));
    const sig = parts.join(',') + '#' + equipped.join(',');
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      if (redrawNow) this.cdr.detectChanges(); else this.cdr.markForCheck();
    }
  }

  /** Slots holding at least one vaulted piece. */
  filledSlots(): string[] { return this.slots.filter(s => this.getVaultedItemsForSlot(s).length > 0); }
  /** Slots with nothing vaulted, shown as one summary line. */
  emptySlots(): string[] { return this.slots.filter(s => this.getVaultedItemsForSlot(s).length === 0); }

  toggleSort(): void { this.sortByLevel = !this.sortByLevel; }

  constructor(
    public playerService: PlayerManagementService,
    private relicService: RelicManagerService,
    private cdr: ChangeDetectorRef
  ) { }


  /**
   * Get the set vault from player service
   */
  get vault(): SetVault {
    return this.playerService.setVault;
  }

  /**
   * Get currently equipped item in a slot
   */
  getEquippedItem(slot: string): Item | null {
    return this.playerService.player.inventorySet.slots.get(slot) || null;
  }

  /**
   * Get all vaulted set items for a specific slot
   */
  getVaultedItemsForSlot(slot: string): { setId: string; item: Item }[] {
    const stable = stableList(this.vaultedCache.get(slot), this.computeVaultedItemsForSlot(slot),
      (a, b) => a.setId === b.setId && a.item === b.item);
    this.vaultedCache.set(slot, stable);
    return stable;
  }

  private vaultedCache = new Map<string, { setId: string; item: Item }[]>();
  private activeBonusesCache: { setName: string; piecesEquipped: number; totalPieces: number; bonuses: string[] }[] = [];
  trackBySetId(_: number, v: { setId: string }): string { return v.setId; }

  private computeVaultedItemsForSlot(slot: string): { setId: string; item: Item }[] {
    const items: { setId: string; item: Item }[] = [];

    Object.keys(this.vault.sets).forEach(setId => {
      const item = getSetItem(this.vault, setId, slot);
      if (item) {
        items.push({ setId, item });
      }
    });

    return items.sort((a, b) => this.sortByLevel
      ? b.item.level - a.item.level
      : this.getSetName(a.setId).localeCompare(this.getSetName(b.setId)));
  }

  /**
   * Swap a vaulted set item with currently equipped item
   */
  swapItem(setId: string, slot: string): void {
    const equipped = this.getEquippedItem(slot);

    // Swap returns the item to equip
    const itemToEquip = swapSetItem(this.vault, setId, slot, equipped);
    if (itemToEquip) {
      this.playerService.player.inventorySet.addItem(itemToEquip);
      this.playerService.updateAllBonuses();
      this.swapMessage = `Equipped ${itemToEquip.name} in ${slot}`;
    }
  }

  /**
   * Check if an item is currently equipped
   */
  isEquipped(setId: string, slot: string): boolean {
    const equipped = this.getEquippedItem(slot);
    return equipped?.setId === setId && equipped?.slot === slot;
  }

  /**
   * Get the set name for display
   */
  getSetName(setId: string): string {
    const set = this.availableSets.find(s => s.id === setId);
    return set?.name || setId;
  }

  /**
   * Get active set bonuses for display
   */
  getActiveSetBonuses(): { setName: string; piecesEquipped: number; totalPieces: number; bonuses: string[] }[] {
    this.activeBonusesCache = stableList(this.activeBonusesCache, this.computeActiveSetBonuses());
    return this.activeBonusesCache;
  }

  private computeActiveSetBonuses(): { setName: string; piecesEquipped: number; totalPieces: number; bonuses: string[] }[] {
    const activeBonuses = getActiveSetBonuses(this.playerService.player.inventorySet.slots, ITEM_SETS);

    // Group by set
    const setGroups = new Map<string, any[]>();
    activeBonuses.forEach((ab: any) => {
      if (!setGroups.has(ab.setId)) {
        setGroups.set(ab.setId, []);
      }
      setGroups.get(ab.setId)!.push(ab.bonus);
    });

    // Convert to display format
    const result: { setName: string; piecesEquipped: number; totalPieces: number; bonuses: string[] }[] = [];
    setGroups.forEach((bonuses, setId) => {
      const set = this.availableSets.find(s => s.id === setId);
      if (set) {
        // Count equipped pieces
        let piecesEquipped = 0;
        this.playerService.player.inventorySet.slots.forEach(item => {
          if (item?.setId === setId) piecesEquipped++;
        });

        const bonusDescriptions = bonuses.map(b => `(${b.pieces}) ${b.description}`);
        result.push({
          setName: set.name,
          piecesEquipped,
          totalPieces: set.slots.length,
          bonuses: bonusDescriptions
        });
      }
    });

    return result;
  }

  /**
   * Get total vault size for display
   */
  getTotalVaultedItems(): number {
    let count = 0;
    Object.keys(this.vault.sets).forEach(setId => {
      Object.keys(this.vault.sets[setId]).forEach(() => {
        count++;
      });
    });
    return count;
  }
}
