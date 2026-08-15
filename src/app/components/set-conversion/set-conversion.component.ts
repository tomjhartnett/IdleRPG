import { Component, OnInit } from '@angular/core';
import { PlayerManagementService } from '../../services/player-management.service';
import { ItemGeneratorService } from '../../services/item-generator.service';
import { ITEM_SETS, ItemSet } from '../../models/item-set.model';
import { Item } from '../../models/item.model';
import { getSetItem, addOrUpgradeSetItem, swapSetItem } from '../../models/set-vault.model';

@Component({
  selector: 'app-set-conversion',
  templateUrl: './set-conversion.component.html',
  styleUrls: ['./set-conversion.component.css']
})
export class SetConversionComponent implements OnInit {
  availableSets: ItemSet[] = ITEM_SETS;
  slots = ['Head', 'Neck', 'Shoulders', 'Back', 'Chest', 'Wrists', 'Hands', 'Waist', 'Legs', 'Feet', 'Finger', 'Trinket', 'Main Hand', 'Off Hand'];

  constructor(
    public playerService: PlayerManagementService,
    private itemGenerator: ItemGeneratorService
  ) { }

  ngOnInit(): void {
  }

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

  /**
   * Get cost for a set piece based on set tier
   */
  getPieceCost(set: ItemSet): number {
    const costs: Record<string, number> = {
      'Common': 1,
      'Uncommon': 5,
      'Rare': 10,
      'Epic': 15,
      'Legendary': 25,
      'Mythic': 50
    };
    return costs[set.tier] || 10;
  }

  /**
   * Check if player can buy a specific piece
   */
  canBuyPiece(setId: string, slot: string): boolean {
    // Can't buy if already have it
    if (this.hasSetPiece(setId, slot)) {
      return false;
    }

    const set = this.availableSets.find(s => s.id === setId);
    if (!set) return false;

    const cost = this.getPieceCost(set);

    // Need enough tokens
    return this.setTokens >= cost;
  }

  /**
   * Buy a set piece with tokens
   */
  buyPiece(setId: string, slot: string): void {
    if (!this.canBuyPiece(setId, slot)) {
      return;
    }

    const set = this.availableSets.find(s => s.id === setId);
    if (!set) return;

    const cost = this.getPieceCost(set);

    // Get player level for item generation
    const playerLevel = this.playerService.player.level;

    // Generate the set item
    const newItem = this.itemGenerator.generateSetItem(
      playerLevel,
      setId,
      set.name,
      slot,
      set.tier
    );

    // Add to vault
    addOrUpgradeSetItem(this.playerService.setVault, newItem);

    // Deduct tokens
    if (this.playerService.spendSetTokens(cost)) {
      console.log(`✅ Purchased ${set.name} ${slot} (spent ${cost} tokens)`);
    }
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
      console.log(`⚔️ Equipped ${itemToEquip.name}`);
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

  /**
   * Check if player can convert (i.e. has enough tokens and at least one piece is available to convert)
   */
  canConvert(setId: string): boolean {
    const pieces = this.getPiecesForSet(setId);
    // Need at least one slot where we don't already have the item in vault
    const missing = pieces.some(p => p.item === null);
    const set = this.availableSets.find(s => s.id === setId);
    if (!set) return false;
    const cost = this.getPieceCost(set);
    return missing && this.setTokens >= cost;
  }
}
