/**
 * Save/Load Manager Service
 * Handles versioned save data with migration support
 */

export interface SaveData {
  version: number;
  timestamp: number;
  checksum?: string;

  // Player data
  player: {
    level: number;
    xp: number;
    skillPoints: number;
    skills: any[];
    inventory: any;
  };

  // Progression data
  gold: number;
  totalKills: number;
  smithingUnlocked: boolean;
  relicsUnlocked: boolean;
  prestigeUnlocked: boolean;

  // Bestiary data
  bestiary: Record<string, number>;
  highestMonsterLevelKilled: number;

  // Relics data
  relics: Array<{
    id: string;
    name: string;
    level: number;
    xp: number;
    xpToNext: number;
    ascended: boolean;
  }>;
  equippedRelicId: string | null;

  // Prestige data
  prestigePath: any | null;

  // Loadouts data
  loadouts?: any[];

  // Set Vault data (stores collected set items)
  setVault?: any;

  // Set Conversion data
  setTokens?: number;

  // Research Bank data
  researchCredits?: number;
  researchUpgrades?: Record<string, number>;

  // v2: Modifier system integration
  activeModifiers?: any[];
  modifierSnapshot?: any;

  // Onboarding state. Stored per save slot so a second character gets its own
  // tutorials and unlocks instead of inheriting the first character's.
  // Absent on pre-v3 saves, which are treated as "tutorials not yet seen".
  tutorialProgress?: any;
  featureUnlocks?: any;

  /** Per-run history powering the rebirth recovery comparison. */
  runHistory?: any;

  /** Player-chosen risk policy for encounter selection. */
  encounter?: any;
}

export interface SaveMetadata {
  slot: number;
  timestamp: number;
  playerLevel: number;
  totalKills: number;
}

const CURRENT_VERSION = 2;
const SAVE_KEY_PREFIX = 'idleRpg_save_';
const METADATA_KEY = 'idleRpg_metadata';

/**
 * Generate simple checksum for save data integrity
 * Uses djb2 hash algorithm
 */
function generateChecksum(data: string): string {
  let hash = 5381;
  for (let i = 0; i < data.length; i++) {
    hash = ((hash << 5) + hash) + data.charCodeAt(i);
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}

/**
 * Validate save data checksum
 */
function validateChecksum(data: SaveData, serialized: string): boolean {
  if (!data.checksum) return true; // No checksum to validate

  // Remove checksum field from serialized data before recalculating
  const dataWithoutChecksum = { ...data };
  delete dataWithoutChecksum.checksum;
  const recalculated = generateChecksum(JSON.stringify(dataWithoutChecksum));

  return data.checksum === recalculated;
}

/**
 * Migration function type
 */
type MigrationFn = (data: any) => any;

/**
 * Migration registry - maps from version to migration function
 */
const MIGRATIONS: Map<number, MigrationFn> = new Map([
  [0, migrateV0toV1],
  [1, migrateV1toV2]
]);

/**
 * Migrate from v0 to v1
 */
function migrateV0toV1(data: any): any {
  return {
    ...data,
    version: 1,
    highestMonsterLevelKilled: data.highestMonsterLevelKilled || 0
  };
}

/**
 * Migrate from v1 to v2
 * Add modifier system integration fields
 */
function migrateV1toV2(data: any): any {
  return {
    ...data,
    version: 2,
    // Add new fields for P0.1 modifier system
    activeModifiers: data.activeModifiers || [],
    modifierSnapshot: data.modifierSnapshot || null
  };
}

export class SaveLoadService {

  /**
   * Save current game state to localStorage
   */
  save(slot: number = 0): boolean {
    try {
      const saveData = this.createSaveData();

      // Generate checksum (without checksum field itself)
      const dataForChecksum = JSON.stringify(saveData);
      saveData.checksum = generateChecksum(dataForChecksum);

      const serialized = JSON.stringify(saveData);

      // Atomic write: use temp key first, then rename
      const tempKey = `${SAVE_KEY_PREFIX}${slot}_temp`;
      const finalKey = `${SAVE_KEY_PREFIX}${slot}`;

      localStorage.setItem(tempKey, serialized);

      // Verify write succeeded
      const verification = localStorage.getItem(tempKey);
      if (!verification || verification !== serialized) {
        throw new Error('Write verification failed');
      }

      // Move temp to final
      localStorage.setItem(finalKey, serialized);
      localStorage.removeItem(tempKey);

      this.updateMetadata(slot, saveData);

      // Removed console.log to reduce spam
      return true;
    } catch (error) {
      console.error('Failed to save game:', error);
      return false;
    }
  }

  /**
   * Load game state from localStorage
   */
  load(slot: number = 0): SaveData | null {
    try {
      const serialized = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
      if (!serialized) {
        console.log(`No save found in slot ${slot}`);
        return null;
      }

      const rawData = JSON.parse(serialized);

      // Validate checksum if present
      if (rawData.checksum && !validateChecksum(rawData, serialized)) {
        console.error('Save data checksum validation failed! Data may be corrupted.');
        // Optionally, could return null or try to recover
        // For now, we'll continue but log the warning
      }

      // Run migrations
      const migratedData = this.migrate(rawData);

      console.log(`Game loaded from slot ${slot} (v${rawData.version} → v${migratedData.version})`);
      return migratedData;
    } catch (error) {
      console.error('Failed to load game:', error);
      return null;
    }
  }

  /**
   * Delete a save slot
   */
  deleteSave(slot: number): void {
    localStorage.removeItem(`${SAVE_KEY_PREFIX}${slot}`);
    this.removeMetadata(slot);
    console.log(`Deleted save slot ${slot}`);
  }

  /**
   * Get metadata for all save slots
   */
  getAllSaveMetadata(): SaveMetadata[] {
    const metadataJson = localStorage.getItem(METADATA_KEY);
    if (!metadataJson) return [];

    try {
      return JSON.parse(metadataJson);
    } catch {
      return [];
    }
  }

  /**
   * Get metadata for a specific save slot
   */
  getMetadata(slot: number): SaveMetadata | null {
    const allMetadata = this.getAllSaveMetadata();
    return allMetadata.find(m => m.slot === slot) || null;
  }

  /**
   * Check if a save exists in a slot
   */
  hasSave(slot: number): boolean {
    return localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`) !== null;
  }

  /**
   * Create save data from current game state
   * Override this method to inject actual game services
   */
  protected createSaveData(): SaveData {
    // This will be overridden by the actual implementation
    // that has access to all the game services
    throw new Error('createSaveData must be overridden');
  }

  /**
   * Migrate old save data to current version
   * Runs all migrations in sequence from save version to CURRENT_VERSION
   */
  private migrate(data: any): SaveData {
    let currentData = { ...data };
    const startVersion = currentData.version || 0;

    if (startVersion === CURRENT_VERSION) {
      return currentData as SaveData;
    }

    // Create backup before migration
    const backup = JSON.stringify(currentData);

    try {
      // Run migrations sequentially
      for (let version = startVersion; version < CURRENT_VERSION; version++) {
        const migrationFn = MIGRATIONS.get(version);
        if (migrationFn) {
          console.log(`Running migration v${version} → v${version + 1}`);
          currentData = migrationFn(currentData);
        } else {
          console.warn(`No migration found for v${version} → v${version + 1}, skipping`);
          currentData.version = version + 1;
        }
      }

      return currentData as SaveData;
    } catch (error) {
      console.error('Migration failed, rolling back:', error);
      // Rollback to original data
      return JSON.parse(backup);
    }
  }

  /**
   * Update metadata for a save slot
   */
  private updateMetadata(slot: number, saveData: SaveData): void {
    const allMetadata = this.getAllSaveMetadata();
    const existingIndex = allMetadata.findIndex(m => m.slot === slot);

    const metadata: SaveMetadata = {
      slot,
      timestamp: saveData.timestamp,
      playerLevel: saveData.player.level,
      totalKills: saveData.totalKills
    };

    if (existingIndex >= 0) {
      allMetadata[existingIndex] = metadata;
    } else {
      allMetadata.push(metadata);
    }

    localStorage.setItem(METADATA_KEY, JSON.stringify(allMetadata));
  }

  /**
   * Remove metadata for a save slot
   */
  private removeMetadata(slot: number): void {
    const allMetadata = this.getAllSaveMetadata();
    const filtered = allMetadata.filter(m => m.slot !== slot);
    localStorage.setItem(METADATA_KEY, JSON.stringify(filtered));
  }

  /**
   * Export save to JSON file
   */
  exportSave(slot: number): void {
    const saveData = this.load(slot);
    if (!saveData) {
      console.error('No save to export');
      return;
    }

    const json = JSON.stringify(saveData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `idleRpg_save_${slot}_${Date.now()}.json`;
    a.click();

    URL.revokeObjectURL(url);
  }

  /**
   * Import save from JSON file
   */
  async importSave(file: File, slot: number): Promise<boolean> {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const migratedData = this.migrate(data);

      localStorage.setItem(`${SAVE_KEY_PREFIX}${slot}`, JSON.stringify(migratedData));
      this.updateMetadata(slot, migratedData);

      console.log(`Imported save to slot ${slot}`);
      return true;
    } catch (error) {
      console.error('Failed to import save:', error);
      return false;
    }
  }
}
