import { Injectable } from '@angular/core';
import { GameSaveService } from './game-save.service';
import { SaveData, SaveMetadata } from './save-load.service';
import { BehaviorSubject, Observable } from 'rxjs';

export interface SaveSlot {
  slot: number;
  metadata: SaveMetadata | null;
  exists: boolean;
}

export interface GameSettings {
  showPercents: boolean;
  autoMode: boolean;
  fastMode: boolean;
  itemFilter: {
    minRarity: string;
    minLevel: number;
    onlyUpgrades: boolean;
    isFiltering: boolean;
    autoUpgradeSetItems: boolean;
  };
}

const DEFAULT_SETTINGS: GameSettings = {
  showPercents: false,
  autoMode: false,
  fastMode: false,
  itemFilter: {
    minRarity: 'Common',
    minLevel: 1,
    onlyUpgrades: false,
    isFiltering: false,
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
        exists: metadata !== null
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

  /**
   * Delete a save slot
   */
  deleteSlot(slot: number): void {
    this.gameSaveService.deleteSave(slot);
    if (this.currentSlot$.value === slot) {
      this.currentSlot$.next(null);
    }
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
    this.updateSettings({ fastMode: !current.fastMode });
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
        this.settings$.next({ ...DEFAULT_SETTINGS, ...settings });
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

