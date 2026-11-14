import {Injectable} from '@angular/core';
import {PlayerManagementService} from "./player-management.service";
import {ItemGeneratorService} from "./item-generator.service";
import {ItemFilterService} from "./item-filter.service";
import {TutorialService} from "./tutorial.service";
import {GameEventsService, LootOutcome} from "./game-events.service";
import {Monster} from "../models/entity.model";
import {Item, Weapon, weaponBeats} from "../models/item.model";
import {canDropSetItem, getSetForDrop, getSlotForSetDrop} from "../models/set-drop.model";
import {addOrUpgradeSetItem} from "../models/set-vault.model";
import {ITEM_SETS} from "../models/item-set.model";
import {MIMIC_LOOT_LEVEL_BONUS} from "../engine/zones";
import {lootLevel} from "../engine/rewards";
import {random} from "../utils/rng";

/** What the fight that dropped the loot looked like. */
export interface LootRoll {
  monster: Monster;
  /** Milestone level of the boss beaten, or null. Bosses drop set pieces at their level. */
  bossLevel: number | null;
  /** The encounter's loot multiplier (1 for bosses). */
  lootMultiplier: number;
  /** True when the monster was a Mimic (Patch C): rarer, higher-level drops. */
  mimic: boolean;
}

/**
 * Rolls a win's item and routes it through the loot filter: set vault, set-piece upgrades,
 * auto-equip, or a manual decision (CORE-7: split out of CombatManagerService).
 *
 * Holds no state of its own; the reward item and the fight phase stay on CombatManagerService.
 * Must not inject CombatManagerService (it is injected by it).
 */
@Injectable({
  providedIn: 'root'
})
export class LootRouterService {
  constructor(
    private itemGeneratorService: ItemGeneratorService,
    private playerManagementService: PlayerManagementService,
    private itemFilterService: ItemFilterService,
    private tutorialService: TutorialService,
    private gameEvents: GameEventsService
  ) {}

  /** Roll the item a win drops: a set piece from a milestone boss when one is due, else a normal item. */
  rollReward(roll: LootRoll): Item | undefined {
    const player = this.playerManagementService.player;
    const mainHand = player.inventorySet.slots.get('Main Hand') as Weapon | undefined;
    // Guaranteed weapon drop once the player reaches twice the weapon's item level.
    const slot = mainHand && player.level >= mainHand.level * 2 ? 'Main Hand' : undefined;
    const avoidWeapon = !!mainHand && mainHand.level >= player.level;
    const baseMin = this.itemGeneratorService.getMinDropRarity(roll.monster.rarity);
    const minDropRarity = roll.mimic && ["Common", "Uncommon"].includes(baseMin) ? "Rare" : baseMin;

    // Set pieces drop from milestone bosses, at the boss's level.
    const setItem = roll.bossLevel !== null ? this.rollSetDrop(roll.bossLevel) : undefined;
    return setItem ?? this.itemGeneratorService.generateItem(
      lootLevel(roll.monster.level, player.level, roll.lootMultiplier) + (roll.mimic ? MIMIC_LOOT_LEVEL_BONUS : 0),
      "Random",
      slot,
      avoidWeapon,
      minDropRarity
    );
  }

  /**
   * Sends a dropped item through the loot filter. Returns true when it needs a manual decision.
   * `onEquip` runs when the item is auto-equipped, before it goes on.
   */
  routeLoot(reward: Item, onEquip?: (item: Item) => void): boolean {
    const pms = this.playerManagementService;
    const player = pms.player;
    const mainHand = player.inventorySet.slots.get('Main Hand') as Weapon | undefined;
    if (!this.itemFilterService.isFiltering) { this.emitLoot(reward, 'pending'); return true; }

    // Set items are never discarded.
    if (reward.setId) {
      addOrUpgradeSetItem(pms.setVault, reward);
      pms.updateAllBonuses();
      this.emitLoot(reward, 'vaulted');
      return false;
    }

    if (this.itemFilterService.autoUpgradeSetItems && this.absorbIntoVault(reward)) {
      this.emitLoot(reward, 'absorbed');
      return false;
    }

    if (this.itemFilterService.autoUpgradeSetItems) {
      const target = this.itemFilterService.canUpgradeSetItem(reward, player.inventorySet.slots);
      if (target) {
        this.itemFilterService.upgradeSetItem(target, reward);
        this.emitLoot(reward, 'absorbed');
        return false;
      }
    }

    if (!this.itemFilterService.isAutoEquiping) { this.emitLoot(reward, 'pending'); return true; }

    const oldItem = player.inventorySet.slots.get(reward.slot);
    // Score the drop at the current item's smithing level so the comparison is like for like;
    // equip() then carries that +N to the drop.
    const ownReinforce = reward.reinforceLevel;
    if (oldItem) reward.reinforceLevel = oldItem.reinforceLevel || 0;
    this.itemFilterService.scoreItem(reward);
    reward.reinforceLevel = ownReinforce;
    if (oldItem) this.itemFilterService.scoreItem(oldItem);

    // An equipped set piece is never auto-replaced by an ordinary drop: its score ignores the
    // set bonus, so a slightly better roll would silently break the set. Higher-level drops
    // already upgrade the piece through the vault above; swapping sets is the player's call.
    if (oldItem?.setId) {
      this.emitLoot(reward, 'discarded');
      return false;
    }

    if (reward.slot === 'Main Hand' && reward instanceof Weapon && mainHand) {
      // Main hand uses a DPS ratio rule rather than the weight score.
      const order = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"];
      const ratio = order.indexOf(reward.rarity) < order.indexOf(mainHand.rarity) ? 1 : 1.5;
      const newDps = parseFloat(reward.DPS);
      const oldDps = parseFloat(mainHand.DPS);
      // Judged on base strength (at the current weapon's stars and smithing).
      if (weaponBeats(reward, mainHand as Weapon, ratio)) {
        this.equip(reward, onEquip);
        this.emitLoot(reward, 'equipped', newDps - oldDps);
      } else if (newDps > oldDps) {
        // RWD-3 / Q-7 (a): a real but sub-threshold main-hand upgrade is the player's call, not "Discarded: worse".
        this.emitLoot(reward, 'pending', newDps - oldDps);
        return true;
      } else {
        this.emitLoot(reward, 'discarded', newDps - oldDps);
      }
      return false;
    }

    const delta = oldItem ? reward.lastUpdatedWeight - oldItem.lastUpdatedWeight : undefined;
    if (!oldItem || oldItem.lastUpdatedWeight <= reward.lastUpdatedWeight) {
      this.equip(reward, onEquip);
      this.emitLoot(reward, 'equipped', delta);
    } else {
      this.emitLoot(reward, 'discarded', delta);
    }
    return false;
  }

  private emitLoot(item: Item, outcome: LootOutcome, upgradeDelta?: number): void {
    const e: any = {
      type: 'loot',
      item: { name: item.name, rarity: item.rarity, level: item.level, slot: item.slot, setId: item.setId, iconPath: item.imagePath },
      outcome
    };
    if (upgradeDelta !== undefined && isFinite(upgradeDelta)) e.upgradeDelta = upgradeDelta;
    this.gameEvents.emit(e);
  }

  private equip(item: Item, onEquip?: (item: Item) => void): void {
    // Auto-equip carries the replaced piece's smithing (+N) to the new one (owner Q-23 (a)).
    const previous = this.playerManagementService.player.inventorySet.slots.get(item.slot);
    if (previous) item.reinforceLevel = previous.reinforceLevel || 0;
    onEquip?.(item);
    this.playerManagementService.player.inventorySet.addItem(item);
    this.playerManagementService.updateAllBonuses();
  }

  /** The set piece a milestone boss drops, or undefined when none is due. */
  rollSetDrop(bossLevel: number): Item | undefined {
    const vault = this.playerManagementService.setVault;
    const vaultedSetIds = Object.keys(vault.sets);
    const allSetsComplete = vaultedSetIds.length >= ITEM_SETS.length &&
      vaultedSetIds.every(setId => {
        const set = ITEM_SETS.find(s => s.id === setId);
        return set && set.slots.every(s => vault.sets[setId] && vault.sets[setId][s]);
      });

    if (allSetsComplete) {
      const set = ITEM_SETS[Math.floor(random() * ITEM_SETS.length)];
      const slot = set.slots[Math.floor(random() * set.slots.length)];
      return this.itemGeneratorService.generateSetItem(bossLevel + 10, set.id, set.name, slot, set.tier);
    }

    if (!canDropSetItem(bossLevel, vaultedSetIds.length).canDrop) return undefined;
    const set = getSetForDrop(bossLevel, undefined, vaultedSetIds);
    if (!set) return undefined;
    const owned = vault.sets[set.id] ? Object.keys(vault.sets[set.id]) : [];
    const item = this.itemGeneratorService.generateSetItem(bossLevel, set.id, set.name, getSlotForSetDrop(set, owned), set.tier);
    this.tutorialService.checkAndTriggerTutorial(bossLevel, 'firstSetItem');
    return item;
  }

  /** A higher-level drop regenerates a vaulted set piece for that slot. Returns true when it did. */
  absorbIntoVault(reward: Item): boolean {
    const pms = this.playerManagementService;
    const vault = pms.setVault;
    // Prefer the set that is equipped in this slot, so the piece you wear is the one upgraded.
    const equippedSetId = pms.player.inventorySet.slots.get(reward.slot)?.setId;
    const setIds = Object.keys(vault.sets).sort((a, b) => (b === equippedSetId ? 1 : 0) - (a === equippedSetId ? 1 : 0));
    for (const setId of setIds) {
      const vaultItem = vault.sets[setId][reward.slot];
      if (!vaultItem || !vaultItem.setId || !vaultItem.setName || reward.level <= vaultItem.level) continue;

      const newLevel = Math.floor(reward.level);
      // The piece moves up in level but stays the same piece: its smithing, Ancient frame and name stay.
      const rescaled = this.itemGeneratorService.generateSetItem(
        newLevel, vaultItem.setId, vaultItem.setName, vaultItem.slot, 'Mythic');
      rescaled.reinforceLevel = vaultItem.reinforceLevel ?? 0;
      rescaled.ancient = !!vaultItem.ancient;
      rescaled.name = vaultItem.name;
      vault.sets[setId][reward.slot] = rescaled;

      const equipped = pms.player.inventorySet.slots.get(reward.slot);
      if (equipped && equipped.setId === setId && equipped.slot === vaultItem.slot && equipped.setName) {
        const upgraded = this.itemGeneratorService.generateSetItem(newLevel, setId, equipped.setName, reward.slot, 'Mythic');
        upgraded.reinforceLevel = equipped.reinforceLevel ?? 0;
        upgraded.ancient = !!equipped.ancient;
        upgraded.name = equipped.name;
        pms.player.inventorySet.slots.set(reward.slot, upgraded);
        pms.player.inventorySet.updateObservable.next(true);
      }
      return true;
    }
    return false;
  }
}
