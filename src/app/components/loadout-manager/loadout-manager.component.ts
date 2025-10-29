import { Component, OnInit } from '@angular/core';
import { PlayerManagementService } from '../../services/player-management.service';
import { RelicManagerService } from '../../services/relic-manager.service';
import { Item } from '../../models/item.model';
import { SetVault, getSetItem, getSetItems, swapSetItem, addOrUpgradeSetItem } from '../../models/set-vault.model';
import { ITEM_SETS, ItemSet } from '../../models/item-set.model';

@Component({
  selector: 'app-loadout-manager',
  templateUrl: './loadout-manager.component.html',
  styleUrls: ['./loadout-manager.component.css']
})
export class LoadoutManagerComponent implements OnInit {
  slots = ['Head', 'Neck', 'Shoulders', 'Back', 'Chest', 'Wrists', 'Hands', 'Waist', 'Legs', 'Feet', 'Finger', 'Trinket', 'Main Hand', 'Off Hand'];
  availableSets: ItemSet[] = ITEM_SETS;
  Math = Math; // Expose Math for template

  constructor(
    public playerService: PlayerManagementService,
    private relicService: RelicManagerService
  ) { }

  ngOnInit(): void {
  }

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
    const items: { setId: string; item: Item }[] = [];

    Object.keys(this.vault.sets).forEach(setId => {
      const item = getSetItem(this.vault, setId, slot);
      if (item) {
        items.push({ setId, item });
      }
    });

    return items;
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
  getActiveSetBonuses(): { setName: string; piecesEquipped: number; bonuses: string[] }[] {
    const { getActiveSetBonuses } = require('../../models/item-set.model');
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
    const result: { setName: string; piecesEquipped: number; bonuses: string[] }[] = [];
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
