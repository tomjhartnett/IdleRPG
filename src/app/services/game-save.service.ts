import { Injectable, Injector, OnDestroy } from '@angular/core';
import { SaveLoadService, SaveData, CURRENT_VERSION, SAVE_KEY_PREFIX, TAB_ID, validateSaveShape } from './save-load.service';
import { PlayerManagementService } from './player-management.service';
import { CombatManagerService } from './combat-manager.service';
import { RelicManagerService } from './relic-manager.service';
import { PrestigeService } from './prestige.service';
import { ItemGeneratorService } from './item-generator.service';
import { TutorialService } from './tutorial.service';
import { FeatureUnlockService } from './feature-unlock.service';
import { RunHistoryService } from './run-history.service';
import { EncounterService } from './encounter.service';
import { BountyService } from './bounty.service';
import { AchievementService } from './achievement.service';
import { RecordsService } from './records.service';
import { OfflineProgressService } from './offline-progress.service';
import { take, Subject, Observable } from 'rxjs';
import { serializeItem, deserializeItem, SerializedItem, validateSerializedItem } from '../utils/item-serialization';
import type { Item } from '../models/item.model';
import { serializeVault, deserializeVault } from '../models/set-vault.model';
import { BackendApiService } from './backend-api.service';
import { environment } from '../../environments/environment';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

/** Result of applying a save to the live game: ok, or a message the caller can show. */
export type ApplyResult = { ok: true } | { ok: false; error: string };

/** A save that passed validation: numbers clamped, collections checked, items already built. */
interface PreparedSave {
  data: SaveData;
  items: Array<[string, Item]>;
}

const MAX_LEVEL = 100000;
// Fresh research levels; shared by new-game reset and load defaults.
const defaultResearch = (): Record<string, number> => ({ combatMastery: 0, defensiveTraining: 0, treasureHunter: 0, quickLearner: 0 });
const clampNum = (v: unknown, min: number, max: number = Number.MAX_SAFE_INTEGER): number =>
  typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(min, v)) : min;
const isPlain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const cleanNumberMap = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (isPlain(v)) {
    for (const [k, n] of Object.entries(v)) {
      if (typeof n === 'number' && isFinite(n)) out[k] = Math.max(0, n);
    }
  }
  return out;
};

@Injectable({
  providedIn: 'root'
})
export class GameSaveService extends SaveLoadService implements OnDestroy {
  /** Minimum gap between throttled writes. */
  static readonly SAVE_INTERVAL_MS = 5000;

  /** Best level ever reached: the player's lifetime peak, run history and records, whichever is highest. */
  private lifetimePeakLevel(): number {
    const p = this.playerService.player;
    return Math.max(p.level, p.peakLevel, this.runHistory.bestPeakLevel, this.runHistory.currentPeak, this.recordsService.highestLevel);
  }

  private activeSlot: number | null = null;
  private lastWriteAt = 0;
  private pendingTimer?: ReturnType<typeof setTimeout>;
  private conflicted = false;
  private readonly conflictSubject = new Subject<string>();
  /** Emits when another tab writes the slot this tab is playing. Autosaving stops until resolved. */
  readonly conflict$: Observable<string> = this.conflictSubject.asObservable();
  private readonly onStorage = (e: StorageEvent) => this.handleStorageEvent(e);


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
    private bountyService: BountyService,
    private achievementService: AchievementService,
    private recordsService: RecordsService,
    private offlineProgress: OfflineProgressService,
    private injector: Injector
  ) {
    super();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.onStorage);
    }
  }

  /**
   * Reset game to fresh state for new game
   */
  resetToNewGame(): ApplyResult {
    this.playerService.restoreBestiaryState(undefined);
    // Create a fresh save with default values
    const freshSave: SaveData = {
      version: CURRENT_VERSION,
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
      researchUpgrades: defaultResearch(),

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
    const applied = this.applySaveData(freshSave);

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
    this.combatService.bossFirstClears = [];
    this.combatService.bossesClearedThisRun = [];
    this.bountyService.reset();
    this.achievementService.reset();
    this.recordsService.reset();
    this.offlineProgress.reset();

    // Generate first monster and start combat
    this.combatService.generateMonster();
    this.combatService.combatStart();

    console.log('Game reset to fresh state with starter weapon and combat started');
    return applied;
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
      ascended: r.ascended,
      awakening: r.awakening ?? 0
    }));

    // Get prestige data using the service's save method
    const prestigeData = this.prestigeService.getSaveData();

    return {
      version: CURRENT_VERSION,
      timestamp: Date.now(),

      player: {
        level: player.level,
        xp: player.xp,
        skillPoints: player.skillPoints,
        skills: [],
        classState: this.playerService.getClassState(),
        bestiaryState: this.playerService.getBestiaryState(),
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
      equippedRelicId2: this.relicService.getEquipped2Sync(),
      relicMaterials: this.relicService.relicMaterials,
      highestReforgeRank: this.relicService.highestReforgeRankSeen,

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
      encounter: this.encounterService.getSaveData(),

      // Wave 2: boss bookkeeping, retention layer, offline-progress snapshot
      bossFirstClears: [...this.combatService.bossFirstClears],
      bossesClearedThisRun: [...this.combatService.bossesClearedThisRun],
      retention: {
        bounties: this.bountyService.serialize(),
        achievements: this.achievementService.serialize(),
        records: this.recordsService.serialize()
      },
      offline: this.offlineProgress.getSnapshot()
    };
  }

  /**
   * Validate a save and build everything that can fail (items) WITHOUT touching game state.
   * Returns the cleaned save, or an error message. Missing fields stay allowed (old saves).
   */
  private prepareSave(saveData: SaveData): PreparedSave | string {
    const shapeError = validateSaveShape(saveData);
    if (shapeError) return shapeError;
    const src: any = saveData;

    const relics: any[] = src.relics ?? [];
    for (const r of relics) {
      if (!isPlain(r) || typeof r['id'] !== 'string') return 'Save file has an invalid relic entry.';
      for (const k of ['level', 'xp', 'xpToNext']) {
        if (r[k] !== undefined && !(typeof r[k] === 'number' && isFinite(r[k] as number))) return 'Save file has an invalid relic value.';
      }
    }

    const vault = src.setVault;
    if (vault !== undefined && vault !== null) {
      if (!isPlain(vault)) return 'Save file has invalid set vault data.';
      if (vault['sets'] !== undefined && vault['sets'] !== null) {
        if (!isPlain(vault['sets'])) return 'Save file has invalid set vault data.';
        if (Object.values(vault['sets']).some(slots => !isPlain(slots))) return 'Save file has invalid set vault data.';
      }
    }

    const items: Array<[string, Item]> = [];
    for (const entry of (src.player.inventory?.slots ?? []) as any[]) {
      if (entry === null || entry === undefined) continue;
      if (!isPlain(entry)) return 'Save file has an invalid inventory slot.';
      if (!entry['item']) continue;
      if (typeof entry['slot'] !== 'string') return 'Save file has an inventory slot with no name.';
      const problem = validateSerializedItem(entry['item']);
      if (problem) return `Save file has a damaged item (${problem}).`;
      try {
        items.push([entry['slot'], deserializeItem(entry['item'] as SerializedItem)]);
      } catch (e) {
        return `Save file has a damaged item (${e instanceof Error ? e.message : String(e)}).`;
      }
    }

    const data: SaveData = {
      ...saveData,
      player: {
        ...saveData.player,
        level: clampNum(saveData.player.level, 1, MAX_LEVEL),
        xp: clampNum(saveData.player.xp, 0),
        skillPoints: clampNum(saveData.player.skillPoints, 0)
      },
      gold: clampNum(saveData.gold, 0),
      totalKills: clampNum(saveData.totalKills, 0),
      highestMonsterLevelKilled: clampNum(saveData.highestMonsterLevelKilled, 0),
      bestiary: cleanNumberMap(saveData.bestiary),
      relics,
      relicMaterials: clampNum(saveData.relicMaterials, 0),
      highestReforgeRank: clampNum(saveData.highestReforgeRank, 0),
      setTokens: clampNum(saveData.setTokens, 0),
      researchCredits: clampNum(saveData.researchCredits, 0),
      researchUpgrades: cleanNumberMap(saveData.researchUpgrades)
    };
    return { data, items };
  }

  /**
   * Apply loaded save data to game state, all or nothing. The save is validated first, so a
   * malformed file is refused before anything changes; if applying still fails part-way the
   * previous state is put back. Returns a typed result the caller can show.
   */
  applySaveData(saveData: SaveData): ApplyResult {
    const prepared = this.prepareSave(saveData);
    if (typeof prepared === 'string') {
      console.error('Refusing to apply save:', prepared);
      return { ok: false, error: prepared };
    }

    let snapshot: PreparedSave | null = null;
    try {
      const before = this.prepareSave(this.createSaveData());
      if (typeof before !== 'string') snapshot = before;
    } catch { /* no snapshot: validation above is the main guard */ }

    try {
      this.applyPrepared(prepared);
      return { ok: true };
    } catch (error) {
      console.error('Applying save failed, restoring previous state:', error);
      if (snapshot) {
        try { this.applyPrepared(snapshot); } catch (e) { console.error('Could not restore previous state:', e); }
      }
      return { ok: false, error: 'The save is damaged and could not be loaded.' };
    }
  }

  private applyPrepared(prepared: PreparedSave): void {
    const saveData = prepared.data;
    // Restore player data
    const player = this.playerService.player;
    const inventory = player.inventorySet;

    player.level = saveData.player.level;
    player.xp = saveData.player.xp;
    player.skillPoints = saveData.player.skillPoints;

    // Class and skill levels. Saves from before classes existed restore as a warrior,
    // and any points spent in the old (inert) skill list are refunded.
    this.playerService.restoreClassState(saveData.player.classState);
    this.playerService.restoreBestiaryState(saveData.player.bestiaryState);
    if (!saveData.player.classState) {
      player.skillPoints += (saveData.player.skills ?? [])
        .reduce((sum: number, s: any) => sum + Math.max(0, (s?.level ?? 1) - 1), 0);
    }

    // Clear every equipment slot first so a save without (say) a Head item cannot
    // inherit the previously loaded character's Head item.
    inventory.slots.clear();

    // Restore inventory items
    prepared.items.forEach(([slotName, item]) => inventory.slots.set(slotName, item));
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
    this.relicService.restoreExtras(saveData.relicMaterials ?? 0, saveData.highestReforgeRank ?? 0);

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
            relic.awakening = savedRelic.awakening ?? 0;
          }
        });

        // Restore equipped relic
        if (saveData.equippedRelicId) {
          this.relicService.equipRelic(saveData.equippedRelicId);
        }
        if (saveData.equippedRelicId2) {
          this.relicService.equipRelic(saveData.equippedRelicId2, 2);
        }
      });
    }

    // Restore prestige, or clear it for a character that has none
    this.prestigeService.resetAll();
    if (saveData.prestigePath) {
      this.prestigeService.loadSaveData(saveData.prestigePath);
    }

    // Restore Set Conversion & Research Bank
    // Each of these is restored OR reset: a save lacking them must not keep the last character's.
    this.playerService.setTokens = saveData.setTokens ?? 0;
    this.playerService.researchCredits = saveData.researchCredits ?? 0;
    this.playerService.researchUpgrades = {
      ...defaultResearch(),
      ...(saveData.researchUpgrades ?? {})
    };
    this.playerService.setVault = deserializeVault(saveData.setVault ?? null);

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

    this.runHistory.loadSaveData(saveData.runHistory ?? undefined);
    this.encounterService.loadSaveData(saveData.encounter ?? undefined);

    // Missing fields (old saves) restore to defaults.
    const extra = saveData;
    const nums = (v: unknown): number[] => Array.isArray(v) ? v.filter((n): n is number => typeof n === 'number') : [];
    this.combatService.bossFirstClears = nums(extra.bossFirstClears);
    this.combatService.bossesClearedThisRun = nums(extra.bossesClearedThisRun);
    this.bountyService.restore(extra.retention?.bounties);
    this.achievementService.restore(extra.retention?.achievements);
    this.recordsService.restore(extra.retention?.records);
    // Old saves keep what they earned: unlock silently up to the lifetime peak level.
    this.featureUnlockService.syncToPeak(this.lifetimePeakLevel());
    this.offlineProgress.restore(extra.offline);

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

  /** Slot that requestSave()/flush() write to and that storage events are checked against. */
  setActiveSlot(slot: number | null): void {
    if (slot !== this.activeSlot) {
      this.clearPending();
      this.conflicted = false;
    }
    this.activeSlot = slot;
  }

  getActiveSlot(): number | null {
    return this.activeSlot;
  }

  /** True when another tab has written the active slot and this tab has stopped saving. */
  hasConflict(): boolean {
    return this.conflicted;
  }

  /** Keep playing in this tab and overwrite the other tab's save from now on. */
  resolveConflictOverwrite(): void {
    this.conflicted = false;
  }

  /**
   * Throttled save: at most one write per SAVE_INTERVAL_MS. The first call after a quiet
   * period writes immediately; calls inside the window collapse into one trailing write.
   */
  requestSave(slot?: number): void {
    if (slot !== undefined) this.setActiveSlot(slot);
    if (this.activeSlot === null || this.conflicted) return;
    if (this.pendingTimer) return; // a trailing write is already queued
    const wait = GameSaveService.SAVE_INTERVAL_MS - (Date.now() - this.lastWriteAt);
    if (wait <= 0) {
      this.writeActive();
    } else {
      this.pendingTimer = setTimeout(() => {
        this.pendingTimer = undefined;
        this.writeActive();
      }, wait);
    }
  }

  /** Write now (cancels any queued trailing write). Call from beforeunload. */
  flush(): boolean {
    this.clearPending();
    return this.writeActive();
  }

  private writeActive(): boolean {
    if (this.activeSlot === null || this.conflicted) return false;
    this.lastWriteAt = Date.now();
    return this.save(this.activeSlot);
  }

  private clearPending(): void {
    if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = undefined;
    }
  }

  private handleStorageEvent(e: StorageEvent): void {
    if (this.activeSlot === null || e.key !== SAVE_KEY_PREFIX + this.activeSlot || !e.newValue) return;
    let writer: string | undefined;
    try { writer = JSON.parse(e.newValue).tabId; } catch { writer = undefined; }
    if (writer === TAB_ID) return;
    this.clearPending();
    if (!this.conflicted) {
      this.conflicted = true;
      this.conflictSubject.next('This save was changed in another tab. Autosave is paused here to avoid overwriting it. Reload to continue from the newer save, or choose to overwrite it.');
    }
  }

  ngOnDestroy(): void {
    this.clearPending();
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', this.onStorage);
    }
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
    if (this.conflicted && slot === this.activeSlot) return false;
    this.activeSlot = slot;
    this.lastWriteAt = Date.now();
    const result = super.save(slot);

    // If backend integration is enabled, push the save async
    if (environment.useBackend) {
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
    this.setActiveSlot(slot);
    const local = super.load(slot);

    if (environment.useBackend) {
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
               const applied = this.applySaveData(serverSave);
               if (!applied.ok) {
                 console.warn(`Ignored backend save for slot ${slot}: ${applied.error}`);
                 return;
               }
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
