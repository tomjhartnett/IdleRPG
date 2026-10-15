import { Injectable } from '@angular/core';
import { GameSaveService } from './game-save.service';
import { SaveData, SaveMetadata, ImportResult } from './save-load.service';
import { BehaviorSubject, Observable } from 'rxjs';

export interface SaveSlot {
  slot: number;
  metadata: SaveMetadata | null;
  exists: boolean;
  /** Save and backup are both unreadable. */
  corrupt?: boolean;
  /** A readable backup exists. */
  hasBackup?: boolean;
}

export interface GameSettings {
  showPercents: boolean;
  autoMode: boolean;
  /** Header "Fast (dev)" toggle: combat at 5x when on, 1x when off. The old `fastMode` key is ignored. */
  fastModeOn: boolean;
  /** Settings schema version; 2 turned loot filtering on for everyone once (the Auto toggle used to force it). */
  version?: number;
  itemFilter: {
    minRarity: string;
    minLevel: number;
    onlyUpgrades: boolean;
    isFiltering: boolean;
    autoUpgradeSetItems: boolean;
  };
}

const DEFAULT_SETTINGS: GameSettings = {
  version: 2,
  showPercents: false,
  autoMode: false,
  fastModeOn: false,
  itemFilter: {
    minRarity: 'Common',
    minLevel: 1,
    onlyUpgrades: true,
    isFiltering: true,
    autoUpgradeSetItems: true
  }
};

@Injectable({
  providedIn: 'root'
})
export class SaveSlotManagerService {
  private currentSlot$ = new BehaviorSubject<number | null>(null);
  private settings$ = new BehaviorSubject<GameSettings>(DEFAULT_SETTINGS);

  private readonly SETTINGS_KEY = 'idleRpg_settings';

  constructor(private gameSaveService: GameSaveService) {
    this.loadSettings();
  }

  /**
   * Get all save slots with metadata
   */
  getAllSlots(): SaveSlot[] {
    const slots: SaveSlot[] = [];

    for (let i = 0; i < 5; i++) {
      const metadata = this.gameSaveService.getMetadata(i);
      slots.push({
        slot: i,
        metadata,
        exists: metadata !== null,
        corrupt: metadata?.corrupt === true,
        hasBackup: metadata !== null && this.gameSaveService.hasBackup(i)
      });
    }

    return slots;
  }

  /**
   * Get current active slot (Observable)
   */
  getCurrentSlot(): Observable<number | null> {
    return this.currentSlot$.asObservable();
  }

  /**
   * Get current active slot value (synchronous)
   */
  getCurrentSlotValue(): number | null {
    return this.currentSlot$.value;
  }

  /**
   * Set current active slot
   */
  setCurrentSlot(slot: number): void {
    this.currentSlot$.next(slot);
    this.gameSaveService.setActiveSlot(slot);
  }

  /**
   * Load a save slot
   */
  loadSlot(slot: number): SaveData | null {
    const data = this.gameSaveService.load(slot);
    if (data) {
      this.setCurrentSlot(slot);
    }
    return data;
  }

  /**
   * Save to current slot
   * Returns Promise that resolves when save is complete
   */
  saveCurrentSlot(): Promise<boolean> {
    return new Promise((resolve) => {
      const slot = this.currentSlot$.value;
      if (slot === null) {
        console.error('No active slot to save to');
        resolve(false);
        return;
      }

      const result = this.gameSaveService.save(slot);
      resolve(result);
    });
  }

  /** Throttled save of the current slot (at most one write per 5s). */
  requestSaveCurrentSlot(): void {
    if (this.currentSlot$.value !== null) {
      this.gameSaveService.requestSave(this.currentSlot$.value);
    }
  }

  /** Write the current slot immediately (use on beforeunload). */
  flushCurrentSlot(): boolean {
    return this.gameSaveService.flush();
  }

  /**
   * Delete a save slot
   */
  deleteSlot(slot: number): void {
    this.gameSaveService.deleteSave(slot);
    if (this.currentSlot$.value === slot) {
      this.currentSlot$.next(null);
      this.gameSaveService.setActiveSlot(null);
    }
  }

  /** Restore a slot's backup over its main save. */
  restoreBackup(slot: number): boolean {
    return this.gameSaveService.restoreBackup(slot);
  }

  /** Download a slot as .json. */
  exportSlot(slot: number): boolean {
    return this.gameSaveService.exportSave(slot);
  }

  /** Import a .json file into a slot (validated before anything is written). */
  importSlot(file: File, slot: number): Promise<ImportResult> {
    return this.gameSaveService.importSave(file, slot);
  }

  /**
   * Check if a slot exists
   */
  slotExists(slot: number): boolean {
    return this.gameSaveService.hasSave(slot);
  }

  /**
   * Create new game in slot
   */
  createNewGame(slot: number): void {
    this.setCurrentSlot(slot);
    // Game will be saved on first action
  }

  /**
   * Get game settings
   */
  getSettings(): Observable<GameSettings> {
    return this.settings$.asObservable();
  }

  /**
   * Get current settings value
   */
  getSettingsValue(): GameSettings {
    return { ...this.settings$.value };
  }

  /**
   * Update settings
   */
  updateSettings(settings: Partial<GameSettings>): void {
    const current = this.settings$.value;
    const updated = { ...current, ...settings };
    this.settings$.next(updated);
    this.saveSettings();
  }

  /**
   * Update item filter settings
   */
  updateItemFilter(filter: Partial<GameSettings['itemFilter']>): void {
    const current = this.settings$.value;
    const updated = {
      ...current,
      itemFilter: { ...current.itemFilter, ...filter }
    };
    this.settings$.next(updated);
    this.saveSettings();
  }

  /**
   * Toggle show percents
   */
  async toggleShowPercents(): Promise<void> {
    const current = this.settings$.value;
    this.updateSettings({ showPercents: !current.showPercents });
    await this.saveCurrentSlot(); // Save game state after toggle
  }

  /**
   * Toggle auto mode
   */
  async toggleAutoMode(): Promise<void> {
    const current = this.settings$.value;
    this.updateSettings({ autoMode: !current.autoMode });
    await this.saveCurrentSlot(); // Save game state after toggle
  }

  /**
   * Toggle fast mode
   */
  async toggleFastMode(): Promise<void> {
    const current = this.settings$.value;
    this.updateSettings({ fastModeOn: !current.fastModeOn });
    await this.saveCurrentSlot(); // Save game state after toggle
  }

  /**
   * Save settings to localStorage
   */
  private saveSettings(): void {
    try {
      localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(this.settings$.value));
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  }

  /**
   * Load settings from localStorage
   */
  private loadSettings(): void {
    try {
      const stored = localStorage.getItem(this.SETTINGS_KEY);
      if (stored) {
        const settings = JSON.parse(stored);
        delete settings.fastMode; // retired key; it must never turn fast mode on
        const merged: GameSettings = {
          ...DEFAULT_SETTINGS,
          ...settings,
          itemFilter: { ...DEFAULT_SETTINGS.itemFilter, ...(settings.itemFilter ?? {}) }
        };
        if ((settings.version ?? 1) < 2) {
          // Before v2 the Auto toggle forced filtering and auto-equip on, so a stored
          // 'false' never stopped the game. With Auto gone it would stop at every drop.
          merged.itemFilter.isFiltering = true;
          merged.itemFilter.onlyUpgrades = true;
          merged.version = 2;
        }
        this.settings$.next(merged);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  /**
   * Reset settings to default
   */
  resetSettings(): void {
    this.settings$.next({ ...DEFAULT_SETTINGS });
    this.saveSettings();
  }
}

