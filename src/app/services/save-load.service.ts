import { devLog } from './dev-log';
import type { ClassState, PlayerManagementService } from './player-management.service';
import type { TutorialService } from './tutorial.service';
import type { FeatureUnlockService } from './feature-unlock.service';
import type { RunHistoryService } from './run-history.service';
import type { EncounterService } from './encounter.service';
import type { BountyService } from './bounty.service';
import type { AchievementService } from './achievement.service';
import type { RecordsService } from './records.service';
import type { OfflineProgressService } from './offline-progress.service';
import type { SerializedItem } from '../utils/item-serialization';
import { Subject } from 'rxjs';
import { random } from '../utils/rng';
import { WEIGHTS_KEY_SLOT_PREFIX } from './storage-keys';

/**
 * Save/Load Manager Service
 * Versioned saves with a rotating backup, validated import/export and migrations.
 */

export interface SaveData {
  version: number;
  timestamp: number;
  checksum?: string;
  /** Tab that wrote this save (multi-tab conflict detection). */
  tabId?: string;

  // Player data
  player: {
    level: number;
    xp: number;
    skillPoints: number;
    skills: unknown[];
    classState?: ClassState;
    bestiaryState?: ReturnType<PlayerManagementService['getBestiaryState']>;
    inventory: { slots: Array<{ slot: string; item: SerializedItem | null } | null> };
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
    awakening?: number;
  }>;
  equippedRelicId: string | null;
  equippedRelicId2?: string | null;
  relicMaterials?: number;
  highestReforgeRank?: number;

  // Prestige data
  prestigePath: unknown | null;

  // Set Vault data (stores collected set items)
  setVault?: unknown;

  // Set Conversion data
  setTokens?: number;

  // Research Bank data
  researchCredits?: number;
  researchUpgrades?: Record<string, number>;

  // v2: Modifier system integration
  activeModifiers?: unknown[];
  modifierSnapshot?: unknown;

  // Onboarding state, stored per save slot. Null/absent means "not yet seen".
  tutorialProgress?: ReturnType<TutorialService['exportProgress']>;
  featureUnlocks?: ReturnType<FeatureUnlockService['getSaveData']>;

  /** Per-run history powering the rebirth recovery comparison. */
  runHistory?: ReturnType<RunHistoryService['getSaveData']>;

  /** Player-chosen risk policy for encounter selection. */
  encounter?: ReturnType<EncounterService['getSaveData']>;

  // Boss bookkeeping (absent in older saves, restored to empty).
  bossFirstClears?: number[];
  bossesClearedThisRun?: number[];
  // Retention layer: bounties, achievements, records.
  retention?: {
    bounties?: ReturnType<BountyService['serialize']>;
    achievements?: ReturnType<AchievementService['serialize']>;
    records?: ReturnType<RecordsService['serialize']>;
  };
  // Offline-progress snapshot.
  offline?: ReturnType<OfflineProgressService['getSnapshot']>;
}

export interface SaveMetadata {
  slot: number;
  timestamp: number;
  playerLevel: number;
  totalKills: number;
  /** Class id, best equipped reforge rank and main-hand tier. Absent in metadata written before the menu overhaul. */
  classId?: string;
  reforgeRank?: number;
  weaponTier?: string;
  /** True when neither the save nor its backup could be read. */
  corrupt?: boolean;
}

/** Menu-card fields derived from a save; tolerant of missing or odd data. */
export function extraMetadata(saveData: SaveData): Pick<SaveMetadata, 'classId' | 'reforgeRank' | 'weaponTier'> {
  const out: Pick<SaveMetadata, 'classId' | 'reforgeRank' | 'weaponTier'> = {};
  const classId = saveData?.player?.classState?.classId;
  if (typeof classId === 'string') out.classId = classId;
  const slots = saveData?.player?.inventory?.slots;
  if (Array.isArray(slots)) {
    let best = 0;
    for (const entry of slots) {
      const item = (entry && (entry.item ?? (entry as unknown as unknown[])[1])) as Partial<SerializedItem> | null | undefined;
      const slotName = entry && (entry.slot ?? (entry as unknown as unknown[])[0]);
      if (!item || typeof item !== 'object') continue;
      const rank = Number(item.reforgeRank) || 0;
      if (rank > best) best = rank;
      if (slotName === 'Main Hand' && typeof item.rarity === 'string') out.weaponTier = item.rarity;
    }
    out.reforgeRank = best;
  }
  return out;
}

export type ImportResult = { ok: true } | { ok: false; error: string };

/** Largest save file importSave will read (a real save is well under 1 MB). */
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export const CURRENT_VERSION = 3;
export const SAVE_KEY_PREFIX = 'idleRpg_save_';
export const BACKUP_SUFFIX = '_backup';
const METADATA_KEY = 'idleRpg_metadata';

/** Identifies this browser tab; stamped on every write so other tabs can spot foreign writes. */
export const TAB_ID: string = random().toString(36).slice(2) + Date.now().toString(36);

/** djb2 hash used as a simple integrity checksum. */
function generateChecksum(data: string): string {
  let hash = 5381;
  for (let i = 0; i < data.length; i++) {
    hash = ((hash << 5) + hash) + data.charCodeAt(i);
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}

/** Checksum of a save object, computed over the object without its checksum field. */
function checksumOf(data: SaveData): string {
  const copy: Partial<SaveData> = { ...data };
  delete copy.checksum;
  return generateChecksum(JSON.stringify(copy));
}

/** True when the save has no checksum or the checksum matches. */
function validateChecksum(data: SaveData): boolean {
  if (!data.checksum) return true;
  return data.checksum === checksumOf(data);
}

/** Returns an error message when the parsed value is not a usable save, otherwise null. */
/**
 * Check import text (size, JSON, shape, checksum) without writing anything. Returns an error
 * message, or null when the text is a valid save. The menu uses it to validate BEFORE asking to replace.
 */
export function checkImportText(text: string): string | null {
  if (typeof text !== 'string' || text.length > MAX_IMPORT_BYTES) return 'That file is too large to be a save.';
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return 'That file is not valid JSON.';
  }
  const shapeError = validateSaveShape(data);
  if (shapeError) return shapeError;
  if (!validateChecksum(data as SaveData)) return 'The save failed its integrity check and may be damaged or edited.';
  return null;
}

export function validateSaveShape(input: unknown): string | null {
  if (!isPlainObject(input)) return 'Save file is not a JSON object.';
  const data = input;
  if (!isPlainObject(data['player'])) return 'Save file has no player data.';
  const player = data['player'];
  if (typeof player['level'] !== 'number' || !isFinite(player['level'])) return 'Save file has an invalid player level.';
  if (data['version'] !== undefined && (typeof data['version'] !== 'number' || data['version'] > CURRENT_VERSION)) {
    return 'Save file is from a newer or unknown version.';
  }
  if (player['skills'] !== undefined && !Array.isArray(player['skills'])) return 'Save file has invalid skills.';
  return validateSaveFields(data);
}

type Raw = Record<string, unknown>;
const isPlainObject = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const isFiniteNum = (v: unknown): boolean => typeof v === 'number' && isFinite(v);

/** Type checks on the fields applySaveData reads. Absent fields are fine (old saves). */
function validateSaveFields(data: Raw): string | null {
  const player = data['player'] as Raw;
  const numeric: Array<[unknown, string]> = [
    [player['xp'], 'xp'], [player['skillPoints'], 'skill points'], [data['gold'], 'gold'],
    [data['totalKills'], 'kill count'], [data['highestMonsterLevelKilled'], 'highest monster level'],
    [data['setTokens'], 'set tokens'], [data['researchCredits'], 'research credits'],
    [data['relicMaterials'], 'relic materials'], [data['highestReforgeRank'], 'reforge rank']
  ];
  for (const [value, label] of numeric) {
    if (value !== undefined && value !== null && !isFiniteNum(value)) return `Save file has an invalid ${label} value.`;
  }
  if (data['relics'] !== undefined && !Array.isArray(data['relics'])) return 'Save file has invalid relics.';
  const inventory = player['inventory'];
  if (inventory !== undefined && inventory !== null) {
    if (!isPlainObject(inventory)) return 'Save file has invalid inventory data.';
    const slots = inventory['slots'];
    if (slots !== undefined && !Array.isArray(slots)) return 'Save file has invalid inventory slots.';
  }
  const objects: Array<[unknown, string]> = [[data['bestiary'], 'bestiary'], [data['researchUpgrades'], 'research upgrades']];
  for (const [value, label] of objects) {
    if (value !== undefined && value !== null && !isPlainObject(value)) return `Save file has invalid ${label} data.`;
  }
  return null;
}

type MigrationFn = (data: Raw) => Raw;

const MIGRATIONS: Map<number, MigrationFn> = new Map([
  [0, migrateV0toV1],
  [1, migrateV1toV2],
  [2, migrateV2toV3]
]);

function migrateV0toV1(data: Raw): Raw {
  return {
    ...data,
    version: 1,
    highestMonsterLevelKilled: data['highestMonsterLevelKilled'] || 0
  };
}

function migrateV1toV2(data: Raw): Raw {
  return {
    ...data,
    version: 2,
    activeModifiers: data['activeModifiers'] || [],
    modifierSnapshot: data['modifierSnapshot'] || null
  };
}

function withReforge(item: unknown): unknown {
  if (isPlainObject(item) && item['reforgeRank'] === undefined) {
    return { ...item, reforgeRank: 0 };
  }
  return item;
}

/**
 * v2 to v3: default every field added since v2 so later code can rely on them.
 * Onboarding and run state default to null (applySaveData treats null as "reset").
 */
export function migrateV2toV3(data: Raw): Raw {
  const out: Raw = {
    ...data,
    version: 3,
    setTokens: data['setTokens'] ?? 0,
    researchCredits: data['researchCredits'] ?? 0,
    researchUpgrades: data['researchUpgrades'] ?? {},
    setVault: data['setVault'] ?? { sets: {}, lastModified: 0 },
    tutorialProgress: data['tutorialProgress'] ?? null,
    featureUnlocks: data['featureUnlocks'] ?? null,
    runHistory: data['runHistory'] ?? null,
    encounter: data['encounter'] ?? null
  };
  const player = out['player'];
  if (isPlainObject(player) && isPlainObject(player['inventory']) && Array.isArray(player['inventory']['slots'])) {
    const slots: unknown[] = player['inventory']['slots'];
    out['player'] = {
      ...player,
      inventory: {
        ...player['inventory'],
        slots: slots.map(s => (isPlainObject(s) ? { ...s, item: withReforge(s['item']) } : s))
      }
    };
  }
  const vault = out['setVault'];
  if (isPlainObject(vault) && isPlainObject(vault['sets'])) {
    const sets: Record<string, Raw> = {};
    Object.entries(vault['sets']).forEach(([setId, slots]) => {
      const converted: Raw = {};
      Object.entries(isPlainObject(slots) ? slots : {}).forEach(([slot, item]) => { converted[slot] = withReforge(item); });
      sets[setId] = converted;
    });
    out['setVault'] = { ...vault, sets };
  }
  return out;
}

/** Run the migration chain on parsed save data. Throws when a migration step fails. */
export function migrateSave(data: unknown): SaveData {
  let current: Raw = isPlainObject(data) ? { ...data } : {};
  const start = Number(current['version']) || 0;
  try {
    for (let v = start; v < CURRENT_VERSION; v++) {
      const fn = MIGRATIONS.get(v);
      if (fn) devLog(`Running migration v${v} → v${v + 1}`);
      current = fn ? fn(current) : { ...current, version: v + 1 };
    }
    return current as unknown as SaveData;
  } catch (error) {
    console.error('Migration failed:', error);
    throw new Error('The save could not be upgraded to the current version.');
  }
}

type ReadResult = { ok: true; raw: unknown; text: string } | { ok: false; missing: boolean };

export class SaveLoadService {
  /** Emits a human-readable message whenever a write fails (quota, storage disabled). */
  readonly saveError$ = new Subject<string>();
  /** Emits the slot number after deleteSave removed it. */
  readonly slotDeleted$ = new Subject<number>();

  protected key(slot: number): string { return `${SAVE_KEY_PREFIX}${slot}`; }
  protected backupKey(slot: number): string { return `${SAVE_KEY_PREFIX}${slot}${BACKUP_SUFFIX}`; }

  /** Read and validate (parse, shape, checksum) one storage key. */
  private readKey(key: string): ReadResult {
    let text: string | null;
    try { text = localStorage.getItem(key); } catch (error) {
      console.warn(`Save read: could not read storage key ${key}`, error);
      return { ok: false, missing: false };
    }
    if (!text) return { ok: false, missing: true };
    try {
      const raw: unknown = JSON.parse(text);
      if (validateSaveShape(raw) !== null) return { ok: false, missing: false };
      if (!validateChecksum(raw as SaveData)) return { ok: false, missing: false };
      return { ok: true, raw, text };
    } catch (error) {
      console.warn(`Save read: could not parse storage key ${key}`, error);
      return { ok: false, missing: false };
    }
  }

  /**
   * Write built save data to a slot: stamps tab id and checksum, rotates the previous good
   * save into the backup key, then writes. Failures are reported on saveError$.
   */
  protected writeSlot(slot: number, saveData: SaveData): boolean {
    try {
      saveData.tabId = TAB_ID;
      delete saveData.checksum;
      saveData.checksum = checksumOf(saveData);
      const serialized = JSON.stringify(saveData);

      const finalKey = this.key(slot);
      const backupKey = this.backupKey(slot);

      const previous = this.readKey(finalKey);
      if (previous.ok) {
        try {
          localStorage.setItem(backupKey, previous.text);
        } catch {
          // No room for a backup: drop the stale one rather than fail the real save.
          localStorage.removeItem(backupKey);
        }
      }

      localStorage.setItem(finalKey, serialized);
      this.updateMetadata(slot, saveData);
      return true;
    } catch (error) {
      console.error('Failed to save game:', error);
      const quota = error instanceof Error && /quota/i.test(error.name + error.message);
      this.saveError$.next(quota
        ? 'Browser storage is full. Progress could not be saved: export your save or free some space.'
        : 'Saving failed: ' + (error instanceof Error ? error.message : String(error)));
      return false;
    }
  }

  /** Save current game state to localStorage */
  save(slot: number = 0): boolean {
    return this.writeSlot(slot, this.createSaveData());
  }

  /**
   * Load game state. Falls back to the backup when the main save is unreadable or fails its
   * checksum; marks the slot corrupt when both are bad.
   */
  load(slot: number = 0): SaveData | null {
    const main = this.readKey(this.key(slot));
    if (main.ok) {
      try {
        const migrated = migrateSave(main.raw);
        this.setCorrupt(slot, false);
        return migrated;
      } catch {
        console.error(`Save in slot ${slot} could not be migrated, trying backup`);
        return this.loadBackup(slot);
      }
    }
    if (main.missing) {
      return null;
    }
    console.error(`Save in slot ${slot} is damaged, trying backup`);
    return this.loadBackup(slot);
  }

  /** Load the slot's backup (restoring it as the main save); marks the slot corrupt when unusable. */
  private loadBackup(slot: number): SaveData | null {
    const backup = this.readKey(this.backupKey(slot));
    if (backup.ok) {
      try {
        const migrated = migrateSave(backup.raw);
        try { localStorage.setItem(this.key(slot), backup.text); } catch (error) {
          console.warn(`Save load: could not write restored backup to slot ${slot}; using it in memory`, error);
          this.saveError$.next('Could not write the restored backup to browser storage; using it in memory.');
        }
        this.setCorrupt(slot, false);
        return migrated;
      } catch (error) {
        console.warn(`Save load: backup for slot ${slot} could not be migrated`, error);
      }
    }
    this.setCorrupt(slot, true);
    return null;
  }

  /** True when the slot has a readable backup. */
  hasBackup(slot: number): boolean {
    return this.readKey(this.backupKey(slot)).ok;
  }

  /** True when the slot was marked damaged (neither save nor backup readable). */
  isCorrupt(slot: number): boolean {
    return this.getMetadata(slot)?.corrupt === true;
  }

  /** Replace the main save with the backup. Returns false when there is no usable backup. */
  restoreBackup(slot: number): boolean {
    const backup = this.readKey(this.backupKey(slot));
    if (!backup.ok) return false;
    try {
      localStorage.setItem(this.key(slot), backup.text);
    } catch {
      this.saveError$.next('Could not restore the backup: browser storage is full.');
      return false;
    }
    // readKey already ran validateSaveShape and validateChecksum on raw.
    this.updateMetadata(slot, backup.raw as SaveData);
    return true;
  }

  /** Delete a save slot, its backup, and its metadata */
  deleteSave(slot: number): void {
    try {
      localStorage.removeItem(this.key(slot));
      localStorage.removeItem(this.backupKey(slot));
      localStorage.removeItem(`${SAVE_KEY_PREFIX}${slot}_temp`); // legacy temp key
      localStorage.removeItem(`${WEIGHTS_KEY_SLOT_PREFIX}${slot}`); // item-filter weights of the deleted character
    } catch (error) {
      console.warn('Could not delete save keys:', error);
    }
    this.slotDeleted$.next(slot); // ItemFilterService drops its in-memory weights for the slot
    this.removeMetadata(slot);
  }

  getAllSaveMetadata(): SaveMetadata[] {
    const metadataJson = localStorage.getItem(METADATA_KEY);
    if (!metadataJson) return [];
    try {
      const parsed = JSON.parse(metadataJson);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn('Save metadata: stored metadata is not valid JSON', error);
      return [];
    }
  }

  getMetadata(slot: number): SaveMetadata | null {
    return this.getAllSaveMetadata().find(m => m.slot === slot) || null;
  }

  hasSave(slot: number): boolean {
    return localStorage.getItem(this.key(slot)) !== null;
  }

  /** Overridden by GameSaveService, which can see the game services. */
  protected createSaveData(): SaveData {
    throw new Error('createSaveData must be overridden');
  }

  private setCorrupt(slot: number, corrupt: boolean): void {
    const all = this.getAllSaveMetadata();
    const idx = all.findIndex(m => m.slot === slot);
    if (idx < 0) {
      if (!corrupt) return;
      all.push({ slot, timestamp: Date.now(), playerLevel: 0, totalKills: 0, corrupt: true });
    } else {
      if (!!all[idx].corrupt === corrupt) return;
      all[idx] = { ...all[idx], corrupt: corrupt || undefined };
    }
    try { localStorage.setItem(METADATA_KEY, JSON.stringify(all)); } catch (error) {
      console.warn(`Save metadata: could not write corrupt flag for slot ${slot}`, error);
    }
  }

  /**
   * Refresh the slot's menu-card metadata. Never throws: metadata is derived data that can be
   * rebuilt from the slots, so a failed write must not make a landed save look failed.
   */
  private updateMetadata(slot: number, saveData: SaveData): void {
    try {
      const all = this.getAllSaveMetadata();
      const existingIndex = all.findIndex(m => m.slot === slot);
      const metadata: SaveMetadata = {
        slot,
        timestamp: saveData.timestamp,
        playerLevel: saveData.player.level,
        totalKills: saveData.totalKills,
        ...extraMetadata(saveData)
      };
      if (existingIndex >= 0) all[existingIndex] = metadata; else all.push(metadata);
      localStorage.setItem(METADATA_KEY, JSON.stringify(all));
    } catch (error) {
      console.warn('Could not update save metadata:', error);
    }
  }

  private removeMetadata(slot: number): void {
    try {
      const filtered = this.getAllSaveMetadata().filter(m => m.slot !== slot);
      localStorage.setItem(METADATA_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.warn('Could not remove save metadata:', error);
    }
  }

  /** The validated stored JSON text of a slot (main, else backup), or null. */
  getExportText(slot: number): string | null {
    const main = this.readKey(this.key(slot));
    if (main.ok) return main.text;
    const backup = this.readKey(this.backupKey(slot));
    return backup.ok ? backup.text : null;
  }

  /** Download a slot as a .json file. Returns false when there is nothing valid to export. */
  exportSave(slot: number): boolean {
    const text = this.getExportText(slot);
    if (!text) return false;
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `idleRpg_save_${slot}_${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    return true;
  }

  /**
   * Import JSON text into a slot. Parse, shape and checksum are all checked BEFORE anything
   * is written, so a bad file never touches the existing save.
   */
  importSaveText(text: string, slot: number): ImportResult {
    if (typeof text !== 'string' || text.length > MAX_IMPORT_BYTES) {
      return { ok: false, error: 'That file is too large to be a save.' };
    }
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, error: 'That file is not valid JSON.' };
    }
    const shapeError = validateSaveShape(data);
    if (shapeError) return { ok: false, error: shapeError };
    if (!validateChecksum(data as SaveData)) {
      return { ok: false, error: 'The save failed its integrity check and may be damaged or edited.' };
    }
    let migrated: SaveData;
    try {
      migrated = migrateSave(data);
    } catch (error) {
      console.warn('Save import: migration failed', error);
      return { ok: false, error: 'The save could not be upgraded to the current version.' };
    }
    if (!this.writeSlot(slot, migrated)) {
      return { ok: false, error: 'Could not write the save to browser storage.' };
    }
    return { ok: true };
  }

  async importSave(file: File, slot: number): Promise<ImportResult> {
    if (file.size > MAX_IMPORT_BYTES) {
      return { ok: false, error: 'That file is too large to be a save.' };
    }
    try {
      return this.importSaveText(await file.text(), slot);
    } catch {
      return { ok: false, error: 'Could not read that file.' };
    }
  }
}
