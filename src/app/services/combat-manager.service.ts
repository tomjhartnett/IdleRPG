import {Injectable, OnDestroy} from '@angular/core';
import {PlayerManagementService} from "./player-management.service";
import {ItemGeneratorService} from "./item-generator.service";
import {Entity, Monster, Player} from "../models/entity.model";
import {Item, Weapon} from "../models/item.model";
import {ItemFilterService} from "./item-filter.service";
import {RelicManagerService} from "./relic-manager.service";
import {PrestigeService} from "./prestige.service";
import {isBossLevel, isRegularBossLevel, isMilestoneBossLevel, getMilestoneBoss, getBossRewards, awardBossRewards} from "../models/milestone-boss.model";
import {canDropSetItem, getSetForDrop, getSlotForSetDrop, countSetItems, getOwnedSetIds, getOwnedSlotsForSet} from "../models/set-drop.model";
import {ITEM_SETS} from "../models/item-set.model";
import {TutorialService} from "./tutorial.service";
import {FeatureUnlockService} from "./feature-unlock.service";
import {Subscription} from "rxjs";
import {rollAttack} from "../utils/combat-math";
import {RunHistoryService} from "./run-history.service";

@Injectable({
  providedIn: 'root'
})
export class CombatManagerService implements OnDestroy {
  is_testing_mode = false;
  is_slow_test_mode = true;
  private savedFastModeState = false;
  private fastModePausedForTutorial = false;
  private tutorialSubscription?: Subscription;

  /** Item filtering is suppressed while the items tutorial walks the player through a drop. */
  private savedFilteringState = false;
  private filteringPausedForTutorialId?: string;
  private previousTutorialId: string | null = null;

  /** Real timestamp the current fight began, for run-history timing. */
  private combatStartedAt = 0;

  showPercents = false;
  isPaused = false;
  _currentMonster: Monster = new Monster(1, "Common");
  _currentMonsterWeapon: Weapon = this.itemGeneratorService.generateItem(1, "Common", "Main Hand") as Weapon;
  recentAttacks: { damage: number, source: 'player' | 'monster', timestamp: number, wasCrit: boolean }[] = [];
  _rewardItem: Item | undefined;
  autoEquipRewardName: string | undefined;
  currentTimeout: any;
  combatEnded = false;
  currentCombat: number | undefined = undefined;
  private timeouts: any[] = [];
  private monsterGenerated = false;
  lastMonsterHpRatio: number = 1;
  totalKills = 0;

  // Callback for saving after kills (set by AppComponent to avoid circular dependency)
  onKillCallback?: () => void;

  get defaultTick(): number {
    return this.is_testing_mode && !this.is_slow_test_mode ? 1 : 1000;
  }

  get combatActive(): boolean {
    return !this.combatEnded;
  }

  get playerAttacks(): {minDmg: number, maxDmg: number, attSpd: number}[] {
    return this.playerManagementService.attacks;
  }

  get monsterAttacks(): {minDmg: number, maxDmg: number, attSpd: number}[] {
    return [{minDmg: Math.floor(this._currentMonsterWeapon.minDamage * (1 + (this._currentMonster.percentDmgUp/100))), maxDmg: Math.ceil(this._currentMonsterWeapon.maxDamage * (1 + (this._currentMonster.percentDmgUp/100))), attSpd: this._currentMonsterWeapon.attackSpeed}]
  }

  constructor(
    private itemGeneratorService: ItemGeneratorService,
    private playerManagementService: PlayerManagementService,
    private itemFilterService: ItemFilterService,
    private relicService: RelicManagerService,
    private prestigeService: PrestigeService,
    private tutorialService: TutorialService,
    private featureUnlockService: FeatureUnlockService,
    private runHistory: RunHistoryService
  ) {
    if(this.is_testing_mode) {
      this.itemFilterService.setFiltering(true);
      this.itemFilterService.setAutoEquip(true);
    }

    // Slow combat down while a tutorial is on screen. Owning this here (rather than
    // having TutorialService reach back into us) keeps the dependency one-way.
    this.tutorialSubscription = this.tutorialService.getCurrentTutorial().subscribe(tutorial => {
      if (tutorial) {
        this.pauseFastModeForTutorial();
      } else {
        this.resumeFastModeAfterTutorial();
        // Only restore filtering once the tutorial that suppressed it has actually
        // finished - not when some earlier tutorial in the queue closes.
        if (this.previousTutorialId &&
            this.previousTutorialId === this.filteringPausedForTutorialId) {
          this.restoreFilteringAfterTutorial();
        }
      }
      this.previousTutorialId = tutorial ? tutorial.id : null;
    });

    this.combatStart();
  }

  /**
   * Angular calls this when the injector is destroyed, including between specs.
   * Without it the constructor's combatStart() chain keeps rescheduling itself and
   * holds the test browser open until Karma times out.
   */
  ngOnDestroy(): void {
    this.destroy();
  }

  /** Stop timers and subscriptions. Called by tests and on teardown. */
  destroy(): void {
    this.tutorialSubscription?.unsubscribe();
    this.tutorialSubscription = undefined;
    this.clearAllTimeouts();
    this.timeouts.forEach(t => clearTimeout(t));
    this.timeouts = [];
    this.combatEnded = true;
  }

  clearAllTimeouts() {
    if (this.currentTimeout) {
      clearTimeout(this.currentTimeout);
      this.currentTimeout = undefined;
    }
  }

  setCombatTimeout(callback: () => void, delay: number): void {
    const timeout = setTimeout(callback, delay);
    this.timeouts.push(timeout);
  }

  get playerSpeedMult(): number {
    // apply speed reduction, clamped so you never go to zero or negative
    const speedRed = Math.min(0.95, this.relicService.totalSpeedReduction);
    const speedMult = Math.max(0.05, 1 - speedRed);
    return this.defaultTick * speedMult;
  }

  combatStart() {
    // Don't start combat if paused (player on different page)
    if (this.isPaused) {
      console.log('Combat paused - not starting');
      return;
    }

    this.monsterGenerated = false;
    this.combatStartedAt = Date.now();
    this.clearAllTimeouts();
    this.timeouts.forEach(t => clearTimeout(t));
    this.timeouts = [];

    const player = this.playerManagementService.player;
    player.heal();

    const combatId = Date.now();
    this.combatEnded = false;
    this.currentCombat = combatId;

    // Trigger first combat tutorial on very first battle
    if (this.totalKills === 0 && player.level === 1) {
      setTimeout(() => {
        if (this.tutorialService && typeof this.tutorialService.checkAndTriggerTutorial === 'function') {
          this.tutorialService.checkAndTriggerTutorial(1, 'firstCombat');
        }
      }, 1000); // Delay 1 second so player can see the combat UI first
    }

    for (let attack of this.monsterAttacks) {
      this.setCombatTimeout(() => {
        this.doAttack(attack, this._currentMonster.critChance, player, combatId);
      }, attack.attSpd * this.defaultTick);
    }

    for (let attack of this.playerAttacks) {
      this.setCombatTimeout(() => {
        this.doAttack(attack, player.critChance, this._currentMonster, combatId);
      }, attack.attSpd * this.playerSpeedMult);
    }
  }

  doAttack(
    attack: {minDmg: number, maxDmg: number, attSpd: number},
    critChance: number,
    target: Entity,
    combatId: number
  ) {
    if (this.combatEnded || this.currentCombat !== combatId) return;

    const player = this.playerManagementService.player;

    if (this._currentMonster.currentHp <= 0 || player.currentHp <= 0) {
      this.endCombat();
      return;
    }

    const { damage, wasCrit } = this.calculateAttack(attack, critChance);
    const finalDmg = target.takeDamage(damage);

    this.recentAttacks.push({
      damage: finalDmg,
      source: target instanceof Player ? 'player' : 'monster',
      wasCrit,
      timestamp: Date.now()
    });

    if (target.currentHp > 0 && player.currentHp > 0) {
      this.setCombatTimeout(() => {
        this.doAttack(attack, critChance, target, combatId);
      }, target instanceof Monster ? attack.attSpd * this.playerSpeedMult : attack.attSpd * this.defaultTick);
    } else {
      this.endCombat();
    }
  }


  endCombat() {
    if (this.combatEnded) {
      console.log("combat already ended, skipping");
      return;
    }

    const monsterHpLost = this._currentMonster.maxHp - this._currentMonster.currentHp;
    const playerHpLost = this.playerManagementService.player.maxHp - this.playerManagementService.player.currentHp;

    const monsterDmgPercent = monsterHpLost / this._currentMonster.maxHp;
    const playerDmgPercent = playerHpLost / this.playerManagementService.player.maxHp;

    const rawRatio = monsterDmgPercent / Math.max(playerDmgPercent, 0.01);
    // Removed console.log to reduce spam
    this.lastMonsterHpRatio = Math.min(2, Math.max(0.5, (this.lastMonsterHpRatio + rawRatio) / 2));

    this.combatEnded = true;
    this.currentCombat = undefined;
    this.clearAllTimeouts();
    this.timeouts.forEach(t => clearTimeout(t));
    this.timeouts = [];

    const player = this.playerManagementService.player;

    // Handle player death in testing mode
    const playerDied = player.currentHp <= 0;
    if (playerDied && !this.is_testing_mode) {
      // Player died and not in testing mode - combat ends with no rewards
      return;
    }

    // Register the kill regardless of whether player died
    this.totalKills++;
    this.playerManagementService.registerMonsterKill(
      this._currentMonster.name,
      this._currentMonster.level
    );

    // Feed the run clock so rebirth can report recovery time in game seconds.
    if (this.combatStartedAt) {
      this.runHistory.advanceTime(this.toGameSeconds(Date.now() - this.combatStartedAt));
      this.combatStartedAt = 0;
    }
    this.runHistory.recordKill(this.playerManagementService.player.level);

    // Save after each kill (via callback to avoid circular dependency)
    if (this.onKillCallback) {
      this.onKillCallback();
    }

    const weapon   = player.inventorySet.slots.get('Main Hand');
    const wLevel   = Math.max(1, weapon?.level ?? player.level);
    const mLevel   = this._currentMonster.level;

    // IMPORTANT: Check for boss rewards BEFORE adding exp
    // (adding exp might level up the player, changing milestone status)
    const currentLevel = player.level;
    const isMilestone = isMilestoneBossLevel(currentLevel);

    // if player's weapon is weaker than the monster, boost exp by (mLevel/wLevel), capped at 3×
    const expMultiplier = wLevel < mLevel
      ? Math.min(3, mLevel / wLevel)
      : 1;

    const baseExp = Math.round(this._currentMonster.xpAwarded * expMultiplier);
    const relicExpBonus = this.relicService.totalExpBonusPercent;
    const researchExpMultiplier = this.playerManagementService.getResearchExpMultiplier();
    const finalExp = Math.round(baseExp * (1 + relicExpBonus) * researchExpMultiplier);

    // Track level before and after adding exp for tutorial triggers
    const oldLevel = player.level;
    player.addExp(finalExp);
    const newLevel = player.level;

    this.relicService.addExp(finalExp);
    this.prestigeService.addXp(1);

    // Trigger tutorials based on level-ups
    if (oldLevel !== newLevel) {
      // Check for feature unlocks
      try {
        this.featureUnlockService.checkAndUnlock(newLevel);
      } catch (e) {
        console.warn('Could not check feature unlocks:', e);
      }

      if (this.tutorialService && typeof this.tutorialService.checkAndTriggerTutorial === 'function') {
        this.tutorialService.checkAndTriggerTutorial(newLevel);

        // Check for specific level unlocks
        if (newLevel === 5 && !this.playerManagementService.smithingUnlocked) {
          this.tutorialService.checkAndTriggerTutorial(newLevel, 'firstSmithingUse');
        }
        if (newLevel === 10 && !this.playerManagementService.relicsUnlocked) {
          this.tutorialService.checkAndTriggerTutorial(newLevel, 'firstRelicEquip');
        }
        if (newLevel === 50 && !this.playerManagementService.prestigeUnlocked) {
          this.tutorialService.checkAndTriggerTutorial(newLevel, 'firstPrestigeView');
        }
      }
    }

    // Award research credits on every kill (1 credit per kill)
    this.playerManagementService.awardResearchCredits(1);

    // Check for boss rewards (using level BEFORE exp was added)
    if (isMilestone) {
      console.log(`🎯 Milestone boss at level ${currentLevel}!`);
      // Award set tokens and skill points for milestone bosses
      const boss = getMilestoneBoss(currentLevel);
      if (boss) {
        const bossRewards = getBossRewards(boss, false); // isFirstClear = false for now
        const result = awardBossRewards(
          bossRewards,
          this.playerManagementService.gold,
          player.skillPoints
        );

        console.log(`🎁 Boss rewards:`, result);

        // Award the rewards
        if (result.setTokens > 0) {
          this.playerManagementService.awardSetTokens(result.setTokens);
        }

        const skillPointsGained = result.skillPoints - player.skillPoints;
        for (let i = 0; i < skillPointsGained; i++) {
          this.playerManagementService.addSkillPoint();
        }

        const goldGained = result.gold - this.playerManagementService.gold;
        if (goldGained > 0) {
          // Apply research gold multiplier
          const researchGoldMultiplier = this.playerManagementService.getResearchGoldMultiplier();
          const finalGold = Math.round(goldGained * researchGoldMultiplier);
          this.playerManagementService.addGold(finalGold);
        }
      }
    }

    this.playerManagementService.checkUnlocks();

    // If player died in testing mode, heal and continue
    if (playerDied && this.is_testing_mode) {
      this.playerManagementService.player.heal();
      this.playerManagementService.player.healMana();
      if(this.playerManagementService.canUpgradeWeapon) {
        this.performRebirth();
        this.generateMonster();
      } else {
        this.generateMonster();
      }
      return; // Exit after healing and generating new monster
    }

    const mainHand = player.inventorySet.slots.get('Main Hand')! as Weapon;
    const slot = mainHand.level * 3 < player.level ? 'Main Hand' : undefined;
    const avoidWeapon = mainHand.level >= player.level;
    const minDropRarity = this.itemGeneratorService.getMinDropRarity(this._currentMonster.rarity);

    // Check if this is a boss level and try to drop set item
    let droppedSetItem = false;
    if (isBossLevel(player.level)) {
      const vault = this.playerManagementService.setVault;
      const vaultedSetIds = Object.keys(vault.sets);

      // Check if all sets are complete (each set has all 6 pieces)
      const allSlotsNeeded = ['Head', 'Neck', 'Shoulders', 'Back', 'Chest', 'Wrists', 'Hands', 'Waist', 'Legs', 'Feet', 'Finger', 'Trinket', 'Main Hand', 'Off Hand'];
      const allSetsComplete = vaultedSetIds.length >= ITEM_SETS.length &&
        vaultedSetIds.every(setId => {
          const setSlots = vault.sets[setId];
          const set = ITEM_SETS.find(s => s.id === setId);
          return set && set.slots.every(slot => setSlots && setSlots[slot]);
        });

      if (allSetsComplete) {
        // All sets complete - drop boosted level set item to upgrade existing pieces
        console.log(`✨ ALL SETS COMPLETE! Dropping +10 level set item for upgrades`);

        // Pick a random set and random slot
        const randomSet = ITEM_SETS[Math.floor(Math.random() * ITEM_SETS.length)];
        const randomSlot = randomSet.slots[Math.floor(Math.random() * randomSet.slots.length)];

        // Generate item at player level + 10
        this._rewardItem = this.itemGeneratorService.generateSetItem(
          player.level + 10,
          randomSet.id,
          randomSet.name,
          randomSlot,
          randomSet.tier
        );

        droppedSetItem = true;
        console.log(`🎉 BOSS DEFEATED! Boosted set item dropped: ${this._rewardItem.name} (Lv${player.level + 10})`);
      } else {
        // Not all sets complete - try to drop a new set piece
        const setItemCount = vaultedSetIds.length;
        const dropInfo = canDropSetItem(player.level, setItemCount);

        if (dropInfo.canDrop) {
          // Get sets player doesn't own yet
          const setToDrop = getSetForDrop(player.level, undefined, vaultedSetIds);

          if (setToDrop) {
            // Check which slots player has for this set in vault
            const ownedSlotsForSet = vault.sets[setToDrop.id] ? Object.keys(vault.sets[setToDrop.id]) : [];

            // Get a slot they don't have yet for this set
            const slotToDrop = getSlotForSetDrop(setToDrop, ownedSlotsForSet);

            // Generate the set item
            this._rewardItem = this.itemGeneratorService.generateSetItem(
              player.level,
              setToDrop.id,
              setToDrop.name,
              slotToDrop,
              setToDrop.tier
            );

            droppedSetItem = true;
            console.log(`🎉 BOSS DEFEATED! New set piece dropped: ${this._rewardItem.name}`);

            // Trigger set item tutorial on first set drop
            if (this.tutorialService && typeof this.tutorialService.checkAndTriggerTutorial === 'function') {
              this.tutorialService.checkAndTriggerTutorial(player.level, 'firstSetItem');
            }
          }
        } else if (!dropInfo.canDrop && dropInfo.reason) {
          console.log(`Boss defeated but no set drop: ${dropInfo.reason}`);
        }
      }
    }

    // If no set item was dropped, generate normal loot
    if (!droppedSetItem) {
      this._rewardItem = this.itemGeneratorService.generateItem(
        Math.max(this._currentMonster.level, player.level),
        "Random",
        slot,
        avoidWeapon,
        minDropRarity
      );
    }

    // Trigger item tutorial after first victory (level 1-2)
    if (this.totalKills === 1 && player.level <= 2 && this._rewardItem) {
      // Suppress filtering so the player actually sees the item choice the tutorial
      // is about to explain. Restored when that tutorial ends (see the subscription
      // in the constructor) so it stays on for the rest of the run.
      this.pauseFilteringForTutorial('items-and-inventory');

      // Show item tutorial after a short delay
      setTimeout(() => {
        if (this.tutorialService && typeof this.tutorialService.checkAndTriggerTutorial === 'function') {
          this.tutorialService.checkAndTriggerTutorial(player.level, 'firstItemEquip');
        }

        // If the tutorial isn't going to run at all (already seen, skipped, or tips
        // are off), don't leave filtering disabled for the rest of the run.
        const status = this.tutorialService.getQueueStatus();
        if (!status.current && !status.queue.includes('items-and-inventory')) {
          this.restoreFilteringAfterTutorial();
        }
      }, 500);
    }

    if (!this.isPaused && this.itemFilterService.isFiltering && this._rewardItem) {
      // NEVER discard set items - always add to vault or upgrade
      if (this._rewardItem.setId) {
        const { addOrUpgradeSetItem } = require('../models/set-vault.model');
        addOrUpgradeSetItem(this.playerManagementService.setVault, this._rewardItem);
        console.log(`✨ Set item added/upgraded in vault: ${this._rewardItem.name}`);

        // Continue to next monster
        this.currentTimeout = setTimeout(() => {
          if (this.playerManagementService.canUpgradeWeapon && this.is_testing_mode) {
            this.performRebirth();
          }
          this.generateMonster();
        }, this.defaultTick);
        return;
      }

      // Check for set item upgrade in vault if reward is higher level non-set item
      if (this.itemFilterService.autoUpgradeSetItems && !this._rewardItem.setId) {
        const vault = this.playerManagementService.setVault;
        const player = this.playerManagementService.player;
        let upgradedVaultItem = false;

        // Check all sets in vault for this slot
        for (const setId of Object.keys(vault.sets)) {
          const setSlots = vault.sets[setId];
          const vaultItem = setSlots[this._rewardItem.slot];

          if (vaultItem && vaultItem.setId && vaultItem.setName && this._rewardItem.level > vaultItem.level) {
            // Regenerate the set item at the new level with proper stats
            const newLevel = Math.floor(this._rewardItem.level);
            const regeneratedItem = this.itemGeneratorService.generateSetItem(
              newLevel,
              vaultItem.setId,
              vaultItem.setName,
              vaultItem.slot,
              'Mythic'
            );

            // Replace the vault item with the regenerated one
            vault.sets[setId][this._rewardItem.slot] = regeneratedItem;

            // ALSO update the equipped item if it's from the same set/slot
            const equippedItem = player.inventorySet.slots.get(this._rewardItem.slot);
            if (equippedItem && equippedItem.setId === setId && equippedItem.slot === vaultItem.slot && equippedItem.setId && equippedItem.setName) {
              // Regenerate the equipped item too
              const equippedRegenerated = this.itemGeneratorService.generateSetItem(
                newLevel,
                equippedItem.setId,
                equippedItem.setName,
                this._rewardItem.slot, // Use reward slot which is guaranteed to be defined
                'Mythic'
              );
              player.inventorySet.slots.set(this._rewardItem.slot, equippedRegenerated);
              player.inventorySet.updateObservable.next(true);
              console.log(`✨ Also upgraded equipped set item to Lv${newLevel}`);
            }

            console.log(`♻️ Absorbed ${this._rewardItem.name} to upgrade vault set item ${regeneratedItem.name} to Lv${newLevel}`);
            upgradedVaultItem = true;
            break;
          }
        }

        if (upgradedVaultItem) {
          // Continue without equipping
          this.currentTimeout = setTimeout(() => {
            if (this.playerManagementService.canUpgradeWeapon && this.is_testing_mode) {
              this.performRebirth();
            }
            this.generateMonster();
          }, this.defaultTick);
          return;
        }
      }

      // Check for equipped set item upgrade
      if (this.itemFilterService.autoUpgradeSetItems) {
        const setUpgradeTarget = this.itemFilterService.canUpgradeSetItem(this._rewardItem, player.inventorySet.slots);
        if (setUpgradeTarget) {
          // Auto-upgrade the equipped set item
          console.log(`♻️ Upgrading equipped set item ${setUpgradeTarget.name} to Lv${this._rewardItem.level}`);
          this.itemFilterService.upgradeSetItem(setUpgradeTarget, this._rewardItem);

          // Continue without adding new item
          this.currentTimeout = setTimeout(() => {
            if (this.playerManagementService.canUpgradeWeapon && this.is_testing_mode) {
              this.performRebirth();
            }
            this.generateMonster();
          }, this.defaultTick);
          return;
        }
      }

      // Normal item filter logic
      this.itemFilterService.scoreItem(this._rewardItem);
      const oldItem = player.inventorySet.slots.get(this._rewardItem.slot);
      if (oldItem) {
        this.itemFilterService.scoreItem(oldItem);
      }

      const isMainHand = this._rewardItem.slot === "Main Hand";
      const autoEquipEnabled = this.itemFilterService.isAutoEquiping;
      const isUpgrade = !oldItem || oldItem.lastUpdatedWeight <= this._rewardItem.lastUpdatedWeight;

      if ((isMainHand && this._rewardItem instanceof Weapon && parseFloat(this._rewardItem.DPS) > (parseFloat(mainHand.DPS) / 2)) || !autoEquipEnabled) {
        // Pause — manual review required
        if(!this.is_testing_mode) {
          console.log("Combat paused: manual review required for", this._rewardItem.name);
        } else {
          let ratio = 1.5;
          const order = ["Common","Uncommon","Rare","Epic","Legendary","Mythic"];
          if (order.indexOf(this._rewardItem.rarity) < order.indexOf(mainHand.rarity)) {
            ratio = 1;
          }
          if (this._rewardItem instanceof Weapon && parseFloat(this._rewardItem.DPS) > (parseFloat(mainHand.DPS) * ratio)) {
            // Auto-equip & continue
            this.autoEquipRewardName = this._rewardItem.name;
            if (this._rewardItem?.name === this.autoEquipRewardName && this._rewardItem) {
              // If it's a set item, add to vault
              if (this._rewardItem.setId) {
                const { addOrUpgradeSetItem } = require('../models/set-vault.model');
                addOrUpgradeSetItem(this.playerManagementService.setVault, this._rewardItem);
                console.log(`✨ Set item added to vault: ${this._rewardItem.name}`);
              }
              player.inventorySet.addItem(this._rewardItem);
              this.playerManagementService.updateAllBonuses(); // Update set bonuses after equipping
            }
            if (this.playerManagementService.canUpgradeWeapon && this.is_testing_mode) {
              this.performRebirth();
              this.generateMonster();
            } else {
              this.generateMonster();
            }
          } else {
            this.generateMonster();
          }
        }
      } else if (isUpgrade) {
        // Auto-equip & continue
        this.autoEquipRewardName = this._rewardItem.name;

        // In fast mode, equip immediately (synchronously) to avoid race conditions
        if (!this.is_slow_test_mode) {
          if (this._rewardItem?.name === this.autoEquipRewardName && this._rewardItem) {
            // If it's a set item, add to vault
            if (this._rewardItem.setId) {
              const { addOrUpgradeSetItem } = require('../models/set-vault.model');
              addOrUpgradeSetItem(this.playerManagementService.setVault, this._rewardItem);
              console.log(`✨ Set item added to vault: ${this._rewardItem.name}`);
            }
            player.inventorySet.addItem(this._rewardItem);
            this.playerManagementService.updateAllBonuses(); // Update set bonuses after equipping
          }
          if(this.playerManagementService.canUpgradeWeapon && this.is_testing_mode) {
            this.performRebirth();
          }
          this.generateMonster();
        } else {
          // Normal mode - use timeout for visual feedback
          this.currentTimeout = setTimeout(() => {
            if (this._rewardItem?.name === this.autoEquipRewardName && this._rewardItem) {
              // If it's a set item, add to vault
              if (this._rewardItem.setId) {
                const { addOrUpgradeSetItem } = require('../models/set-vault.model');
                addOrUpgradeSetItem(this.playerManagementService.setVault, this._rewardItem);
                console.log(`✨ Set item added to vault: ${this._rewardItem.name}`);
              }
              player.inventorySet.addItem(this._rewardItem);
              this.playerManagementService.updateAllBonuses(); // Update set bonuses after equipping
            }
            if(this.playerManagementService.canUpgradeWeapon && this.is_testing_mode) {
              this.performRebirth();
              this.generateMonster();
            } else {
              this.generateMonster();
            }
          }, this.defaultTick);
        }
      } else {
        // Item is worse — skip and continue automatically
        this.currentTimeout = setTimeout(() => {
          if(this.playerManagementService.canUpgradeWeapon && this.is_testing_mode) {
            this.performRebirth();
            this.generateMonster();
          } else {
            this.generateMonster();
          }
        }, this.defaultTick);
      }
    }
  }

  resetCombatState() {
    this.recentAttacks = [];
    this._rewardItem = undefined;
    this.autoEquipRewardName = undefined;
    this.combatEnded = true;
    this.currentCombat = undefined;
    this.monsterGenerated = false;

    // Ensure current monster is "dead" so generateMonster triggers
    this._currentMonster.currentHp = 0;

    if (this.currentTimeout) {
      clearTimeout(this.currentTimeout);
      this.currentTimeout = undefined;
    }

    this.timeouts.forEach(t => clearTimeout(t));
    this.timeouts = [];
  }

  calculateAttack(attack: {minDmg: number, maxDmg: number, attSpd: number}, critChance: number): { damage: number; wasCrit: boolean } {
    // Delegates to shared math so the simulation engine resolves damage identically.
    return rollAttack(attack, critChance, this.relicService.totalCritDmgBonus);
  }

  generateMonster(level: number = this.playerManagementService.player.level, rarity?: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Boss") {
    // Don't generate monsters if paused (player on different page)
    if (this.isPaused) {
      console.log('Combat paused - not generating monster');
      return;
    }

    const player = this.playerManagementService.player;
    if ((!player || player.currentHp <= 0) && !this.combatEnded) {
      console.log("can't generate monster: player dead or invalid");
      return;
    }

    this.monsterGenerated = true;

    this.currentTimeout = undefined;

    // Force Boss rarity every 25 levels (guaranteed bosses)
    if (!rarity && isBossLevel(player.level)) {
      rarity = "Boss";
      console.log(`⚔️ BOSS ENCOUNTER at level ${player.level}!`);
    }

    if (!rarity) {
      rarity = this.getRarity();
    }

    this._currentMonster = new Monster(level * this.generateOffset(), rarity, this.totalKills, this.lastMonsterHpRatio);
    const minRarityForItem: "Common"|"Uncommon"|"Rare"|"Epic"|"Legendary"|"Mythic" =
      (this._currentMonster.rarity === "Boss")
        ? "Mythic"
        : this._currentMonster.rarity;

    this._currentMonsterWeapon = this.itemGeneratorService.generateItem(
      this._currentMonster.level,
      undefined,
      "Main Hand",
      false,
      minRarityForItem
    ) as Weapon;

    this.recentAttacks = [];
    this.playerManagementService.player.currentHp = this.playerManagementService.player.maxHp;

    // Start combat
    setTimeout(() => {
      this.monsterGenerated = false; // reset after short delay
      this.combatStart();
    }, 50); // slight delay helps decouple potential racing logic
  }


  //generates a random +- 20% for level
  generateOffset(): number {
    return (1 + ((Math.floor(Math.random() * 40) - 19)/100));
  }

  getRarity(): "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Boss" {
    const rand = Math.floor(Math.random() * 100) + 1;
    if(rand > 99) {
      return "Boss";
    } else if(rand > 97) {
      return "Legendary";
    } else if(rand > 90) {
      return "Epic";
    } else if(rand > 75) {
      return "Rare";
    } else if(rand > 50) {
      return "Uncommon"
    } else {
      return "Common"
    }
  }

  pauseFastModeForTutorial(): void {
    if (!this.is_slow_test_mode && !this.fastModePausedForTutorial) {
      console.log('⏸️ Pausing fast mode for tutorial');
      this.savedFastModeState = this.is_slow_test_mode;
      this.is_slow_test_mode = true;
      this.fastModePausedForTutorial = true;
    }
  }

  /**
   * Close out the current run, reforge, and begin the next one.
   *
   * All rebirth paths funnel through here so run history is recorded exactly once per
   * rebirth. Previously `upgradeWeapon()` was called from eight separate places.
   */
  performRebirth(): void {
    this.runHistory.completeRun();
    this.playerManagementService.upgradeWeapon();

    const weapon = this.playerManagementService.player.inventorySet.slots.get('Main Hand');
    this.runHistory.startRun(
      this.playerManagementService.player.level,
      this.playerManagementService.currentDps,
      weapon?.tierLabel ?? 'Unknown'
    );
  }

  /**
   * Convert real elapsed milliseconds into in-game seconds.
   * Under Fast Mode the tick is 1ms rather than 1000ms, so real time is scaled back up
   * to keep run timings comparable across speed settings.
   */
  private toGameSeconds(realMs: number): number {
    const scale = this.defaultTick === 1 ? 1000 : 1;
    return (realMs * scale) / 1000;
  }

  /** Suppress item filtering for the duration of `tutorialId`. */
  pauseFilteringForTutorial(tutorialId: string): void {
    if (this.filteringPausedForTutorialId) return;
    this.savedFilteringState = this.itemFilterService.isFiltering;
    this.filteringPausedForTutorialId = tutorialId;
    this.itemFilterService.setFiltering(false);
  }

  /** Put item filtering back the way the player had it before the tutorial. */
  restoreFilteringAfterTutorial(): void {
    if (!this.filteringPausedForTutorialId) return;
    this.itemFilterService.setFiltering(this.savedFilteringState);
    this.filteringPausedForTutorialId = undefined;
  }

  resumeFastModeAfterTutorial(): void {
    if (this.fastModePausedForTutorial) {
      console.log('▶️ Resuming fast mode after tutorial');
      this.is_slow_test_mode = this.savedFastModeState;
      this.fastModePausedForTutorial = false;
    }
  }
}
