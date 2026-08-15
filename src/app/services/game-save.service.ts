import { Injectable, Injector, OnDestroy } from '@angular/core';
import { SaveLoadService, SaveData } from './save-load.service';
import { PlayerManagementService } from './player-management.service';
import { CombatManagerService } from './combat-manager.service';
import { RelicManagerService } from './relic-manager.service';
import { PrestigeService } from './prestige.service';
import { ItemGeneratorService } from './item-generator.service';
import { TutorialService } from './tutorial.service';
import { FeatureUnlockService } from './feature-unlock.service';
import { RunHistoryService } from './run-history.service';
import { EncounterService } from './encounter.service';
import { take } from 'rxjs';
import { serializeItem, deserializeItem, SerializedItem } from '../utils/item-serialization';
import { serializeVault, deserializeVault } from '../models/set-vault.model';
import { BackendApiService } from './backend-api.service';
import { environment } from '../../environments/environment';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GameSaveService extends SaveLoadService implements OnDestroy {
  private autoSaveInterval?: any;


  constructor(
    private playerService: PlayerManagementService,
    private combatService: CombatManagerService,
    private relicService: RelicManagerService,
    private prestigeService: PrestigeService,
    private itemGenerator: ItemGeneratorService,
    private tutorialService: TutorialService,
    private featureUnlockService: FeatureUnlockService,
    private runHistory: RunHistoryService,
    private encounterService: EncounterService,
    private injector: Injector
  ) {
    super();
  }

  /**
   * Reset game to fresh state for new game
   */
  resetToNewGame(): void {
    // Create a fresh save with default values
    const freshSave: SaveData = {
      version: 2,
      timestamp: Date.now(),

      player: {
        level: 1,
        xp: 0,
        skillPoints: 0,
        skills: [],
        inventory: {
          slots: [] // Will be populated with starter weapon below
        }
      },

      gold: 0,
      totalKills: 0,
      smithingUnlocked: false,
      relicsUnlocked: false,
      prestigeUnlocked: false,

      bestiary: {},
      highestMonsterLevelKilled: 0,

      relics: [],
      equippedRelicId: null,

      prestigePath: null,

      // Set Conversion & Research Bank - RESET FOR NEW GAME
      setTokens: 0,
      researchCredits: 0,
      researchUpgrades: {
        combatMastery: 0,
        defensiveTraining: 0,
        treasureHunter: 0,
        quickLearner: 0
      },

      // Set Vault - EMPTY FOR NEW GAME
      setVault: {
        collectedSets: [],
        setItems: {}
      },

      loadouts: [],

      activeModifiers: [],
      modifierSnapshot: null
    };

    // First clear the current inventory
    const player = this.playerService.player;
    const inventory = player.inventorySet;
    inventory.slots.clear();

    // Apply the fresh state
    this.applySaveData(freshSave);

    // Generate and equip a starter weapon (Epic Main Hand level 3)
    const starterWeapon = this.itemGenerator.generateItem(3, "Epic", "Main Hand");
    inventory.slots.set('Main Hand', starterWeapon);
    inventory.updateObservable.next(true);

    // Reset and restart combat
    this.combatService.totalKills = 0;
    this.combatService.clearAllTimeouts();
    this.combatService.combatEnded = true;

    // Reset tutorials and feature unlocks so both appear for the new character
    this.tutorialService.resetTutorials();
    this.featureUnlockService.resetUnlocks();
    this.runHistory.reset();
    this.encounterService.reset();

    // Generate first monster and start combat
    this.combatService.generateMonster();
    this.combatService.combatStart();

    console.log('Game reset to fresh state with starter weapon and combat started');
  }

  /**
   * Create save data from current game state
   */
  protected override createSaveData(): SaveData {
    const player = this.playerService.player;
    const inventory = player.inventorySet;

    // Get relics synchronously (no subscription!)
    const relicsData = this.relicService.getRelicsSync().map(r => ({
      id: r.id,
      name: r.name,
      level: r.level,
      xp: r.xp,
      xpToNext: r.xpToNext,
      ascended: r.ascended
    }));

    // Get prestige data using the service's save method
    const prestigeData = this.prestigeService.getSaveData();

    return {
      version: 2,
      timestamp: Date.now(),

      player: {
        level: player.level,
        xp: player.xp,
        skillPoints: player.skillPoints,
        skills: player.skills.map(s => ({
          name: s.name,
          level: s.level,
          maxLevel: 5
        })),
        inventory: {
          slots: Array.from(inventory.slots.entries()).map(([slot, item]) => ({
            slot,
            item: item ? serializeItem(item) : null
          }))
        }
      },

      gold: this.playerService.gold,
      totalKills: this.combatService.totalKills,
      smithingUnlocked: this.playerService.smithingUnlocked,
      relicsUnlocked: this.playerService.relicsUnlocked,
      prestigeUnlocked: this.playerService.prestigeUnlocked,

      bestiary: { ...this.playerService.bestiary },
      highestMonsterLevelKilled: this.playerService.highestMonsterLevelKilled,

      relics: relicsData,
      equippedRelicId: this.relicService.getEquippedSync(),

      prestigePath: prestigeData,

      // Set Conversion & Research Bank
      setTokens: this.playerService.setTokens,
      researchCredits: this.playerService.researchCredits,
      researchUpgrades: { ...this.playerService.researchUpgrades },

      // Set Vault
      setVault: serializeVault(this.playerService.setVault),

      // Loadouts (TODO: implement proper loadout service)
      loadouts: [],

      // v2: Modifier system (placeholder for future integration)
      activeModifiers: [],
      modifierSnapshot: null,

      // Onboarding state travels with the slot, not the browser
      tutorialProgress: this.tutorialService.exportProgress(),
      featureUnlocks: this.featureUnlockService.getSaveData(),
      runHistory: this.runHistory.getSaveData(),
      encounter: this.encounterService.getSaveData()
    };
  }

  /**
   * Apply loaded save data to game state
   */
  applySaveData(saveData: SaveData): void {
    // Restore player data
    const player = this.playerService.player;
    const inventory = player.inventorySet;

    player.level = saveData.player.level;
    player.xp = saveData.player.xp;
    player.skillPoints = saveData.player.skillPoints;

    // Restore skills
    saveData.player.skills.forEach((savedSkill, index) => {
      if (player.skills[index]) {
        player.skills[index].level = savedSkill.level;
      }
    });
    // Restore inventory items
    if (saveData.player.inventory?.slots) {
      saveData.player.inventory.slots.forEach((slotData: any) => {
        if (slotData.item) {
          const item = deserializeItem(slotData.item as SerializedItem);
          inventory.slots.set(slotData.slot, item);
        }
      });
    }
    // TODO: Full implementation would restore actual items with item generator

    // Restore progression
    this.playerService.gold = saveData.gold;
    this.combatService.totalKills = saveData.totalKills;
    this.playerService.smithingUnlocked = saveData.smithingUnlocked;
    this.playerService.relicsUnlocked = saveData.relicsUnlocked;
    this.playerService.prestigeUnlocked = saveData.prestigeUnlocked;

    // Restore bestiary
    this.playerService.bestiary = { ...saveData.bestiary };
    this.playerService.highestMonsterLevelKilled = saveData.highestMonsterLevelKilled;

    // Restore relics.
    //
    // These services are providedIn:'root', so their state outlives a slot change. Every
    // subsystem below must be explicitly restored OR reset - an `if (saved) restore()`
    // with no else silently carries the previous character's progress into the new one.
    this.relicService.resetRelics();

    if (saveData.relics && saveData.relics.length > 0) {
      this.relicService.getRelics().pipe(take(1)).subscribe(currentRelics => {
        // Update each relic with saved data
        currentRelics.forEach(relic => {
          const savedRelic = saveData.relics.find(r => r.id === relic.id);
          if (savedRelic) {
            relic.level = savedRelic.level;
            relic.xp = savedRelic.xp;
            relic.xpToNext = savedRelic.xpToNext;
            relic.ascended = savedRelic.ascended;
          }
        });

        // Restore equipped relic
        if (saveData.equippedRelicId) {
          this.relicService.equipRelic(saveData.equippedRelicId);
        }
      });
    }

    // Restore prestige, or clear it for a character that has none
    this.prestigeService.resetAll();
    if (saveData.prestigePath) {
      this.prestigeService.loadSaveData(saveData.prestigePath);
    }

    // Restore Set Conversion & Research Bank
    if (saveData.setTokens !== undefined) {
      this.playerService.setTokens = saveData.setTokens;
    }
    if (saveData.researchCredits !== undefined) {
      this.playerService.researchCredits = saveData.researchCredits;
    }
    if (saveData.researchUpgrades) {
      this.playerService.researchUpgrades = { ...saveData.researchUpgrades };
    }

    // Restore Set Vault
    if (saveData.setVault) {
      this.playerService.setVault = deserializeVault(saveData.setVault);
    }

    // Restore onboarding state. Saves written before this was slot-scoped have
    // neither field, so reset to defaults rather than inheriting whatever the
    // previously-loaded character left in memory.
    this.tutorialService.stopActiveTutorial();
    if (saveData.tutorialProgress) {
      this.tutorialService.importProgress(saveData.tutorialProgress);
    } else {
      this.tutorialService.resetTutorials();
    }

    if (saveData.featureUnlocks) {
      this.featureUnlockService.loadSaveData(saveData.featureUnlocks);
    } else {
      this.featureUnlockService.resetUnlocks();
    }

    this.runHistory.loadSaveData(saveData.runHistory);
    this.encounterService.loadSaveData(saveData.encounter);

    // Recompute every cached bonus block on the Player.
    //
    // applySaveData mutates the existing Player rather than constructing a new one, so
    // bestiaryBonuses / relicBonuses / prestigeBonuses / researchBonuses / setBonuses
    // still hold the previous character's values until something recomputes them. That
    // made a freshly loaded character silently inherit the last one's stats.
    this.playerService.player.bestiaryBonuses = {};
    this.playerService.player.relicBonuses = {};
    this.playerService.player.prestigeBonuses = {};
    this.playerService.player.researchBonuses = {};
    this.playerService.player.setBonuses = {};
    this.playerService.updateAllBonuses();

    // IMPORTANT: Heal player to full HP/mana after loading
    // This fixes the bug where player starts at low HP after reload
    player.heal();
    if (player.currentMana !== undefined) {
      player.currentMana = player.maxMana;
    }

    console.log('Save data applied to game state');
  }

  /**
   * Auto-save every N seconds
   */
  startAutoSave(intervalSeconds: number = 60): void {
    this.stopAutoSave();
    this.autoSaveInterval = setInterval(() => {
      this.save(0); // Auto-save to slot 0
      console.log('Auto-saved');
    }, intervalSeconds * 1000);
  }

  /** Stop the autosave interval. Previously it ran forever once started. */
  stopAutoSave(): void {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = undefined;
    }
  }

  ngOnDestroy(): void {
    this.stopAutoSave();
  }

  /**
   * Get metadata for a save slot (delegated to parent)
   */
  override getMetadata(slot: number) {
    return super.getMetadata(slot);
  }

  /**
   * Check if save exists in slot (delegated to parent)
   */
  override hasSave(slot: number): boolean {
    return super.hasSave(slot);
  }

  /**
   * Delete a save slot (delegated to parent)
   */
  override deleteSave(slot: number): void {
    super.deleteSave(slot);
  }

  /**
   * Override save to perform local save (super) and optionally sync to backend
   */
  override save(slot: number = 0): boolean {
    const result = super.save(slot);

    // If backend integration is enabled, push the save async
    if ((environment as any).useBackend) {
      try {
        // Resolve backend service via injector
        let api: BackendApiService | null = null;
        try { api = this.injector.get(BackendApiService); } catch { api = null; }
        if (!api) return result;
        const payload = this.createSaveData();
        api.saveSave(slot, payload).pipe(
          catchError((_err: any) => {
            console.error('Backend save failed, will continue using local save:', _err);
            return of(null);
          })
        ).subscribe(() => {});
      } catch (err) {
        // If backend service cannot be resolved, fall back gracefully
        // Do not treat as fatal — local save remains primary
      }
    }

    return result;
  }

  /**
   * Override load to attempt to merge/replace with backend save when available
   */
  override load(slot: number = 0): SaveData | null {
    const local = super.load(slot);

    if ((environment as any).useBackend) {
      try {
        let api: BackendApiService | null = null;
        try { api = this.injector.get(BackendApiService); } catch { api = null; }
        if (!api) return local;
        api.getSave(slot).pipe(catchError((_err: any) => of(null as any))).subscribe((serverResp: any) => {
           if (!serverResp || !serverResp.payload) return;
           try {
             const serverSave = serverResp.payload as SaveData;
             const serverTs = serverSave.timestamp || 0;
             const localTs = local?.timestamp || 0;
             if (serverTs > localTs) {
               this.applySaveData(serverSave);
               super.save(slot);
               console.log(`Applied backend save for slot ${slot} (server newer).`);
             }
           } catch (err) {
             console.error('Failed to apply backend save:', err);
           }
         });
       } catch (err) {
         // ignore if backend cannot be reached/resolved
       }
     }

    return local;
  }
}
