import { SaveLoadService, SaveData, CURRENT_VERSION, MAX_IMPORT_BYTES, validateSaveShape, migrateSave, checkImportText } from './save-load.service';

/** Minimal concrete service so the load/import path can be tested without the game services. */
class TestSaveLoad extends SaveLoadService {
  data: SaveData = makeSave();
  protected override createSaveData(): SaveData { return JSON.parse(JSON.stringify(this.data)); }
}

function makeSave(over: Partial<SaveData> = {}): SaveData {
  return {
    version: CURRENT_VERSION,
    timestamp: 1000,
    player: {
      level: 7, xp: 10, skillPoints: 1, skills: [],
      classState: { classId: 'mage', skillLevels: {} } as any,
      inventory: { slots: [{ slot: 'Main Hand', item: { rarity: 'Epic', reforgeRank: 2 } }] }
    },
    gold: 50, totalKills: 9, smithingUnlocked: false, relicsUnlocked: false, prestigeUnlocked: false,
    bestiary: {}, highestMonsterLevelKilled: 3, relics: [], equippedRelicId: null, prestigePath: null,
    ...over
  } as SaveData;
}

describe('SaveLoadService', () => {
  let svc: TestSaveLoad;

  beforeEach(() => {
    localStorage.clear();
    svc = new TestSaveLoad();
  });
  afterEach(() => localStorage.clear());

  describe('metadata', () => {
    it('writes class, reforge rank and weapon tier into the slot metadata', () => {
      expect(svc.save(2)).toBe(true);
      const meta = svc.getMetadata(2)!;
      expect(meta.playerLevel).toBe(7);
      expect(meta.totalKills).toBe(9);
      expect(meta.classId).toBe('mage');
      expect(meta.reforgeRank).toBe(2);
      expect(meta.weaponTier).toBe('Epic');
    });

    it('still reports success when only the metadata write fails', () => {
      const real = Storage.prototype.setItem;
      spyOn(Storage.prototype, 'setItem').and.callFake(function (this: Storage, k: string, v: string) {
        if (k === 'idleRpg_metadata') throw new DOMException('full', 'QuotaExceededError');
        return real.call(this, k, v);
      });
      const errors: string[] = [];
      svc.saveError$.subscribe(m => errors.push(m));
      expect(svc.save(0)).toBe(true);
      expect(errors).toEqual([]);
      expect(svc.load(0)?.player.level).toBe(7);
    });

    it('deleteSave does not throw when storage is unavailable', () => {
      svc.save(0);
      spyOn(Storage.prototype, 'setItem').and.throwError('disabled');
      expect(() => svc.deleteSave(0)).not.toThrow();
    });

    it("deleteSave clears that slot's item-filter weights and keeps other slots", () => {
      localStorage.setItem('idleRpg_weights_0', '{"a":1}');
      localStorage.setItem('idleRpg_weights_1', '{"a":2}');
      svc.deleteSave(0);
      expect(localStorage.getItem('idleRpg_weights_0')).toBeNull();
      expect(localStorage.getItem('idleRpg_weights_1')).toBe('{"a":2}');
      localStorage.removeItem('idleRpg_weights_1');
    });
  });

  describe('load and backup', () => {
    it('returns null for an empty slot', () => {
      expect(svc.load(0)).toBeNull();
    });

    it('falls back to the backup when the main save is damaged', () => {
      svc.save(0);
      svc.data = makeSave({ gold: 99 });
      svc.save(0); // first save is rotated into the backup
      localStorage.setItem('idleRpg_save_0', '{broken');
      const loaded = svc.load(0);
      expect(loaded?.gold).toBe(50);
      expect(svc.isCorrupt(0)).toBe(false);
    });

    it('logs a warning and returns the fallback when storage cannot be read', () => {
      const boom = new Error('read blocked');
      const realGet = Storage.prototype.getItem;
      spyOn(Storage.prototype, 'getItem').and.callFake(function (this: Storage, key: string) {
        if (key.startsWith('idleRpg_save_')) throw boom;
        return realGet.call(this, key);
      });
      const warn = spyOn(console, 'warn');
      expect(svc.load(0)).toBeNull();
      expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/could not read storage key/), boom);
    });

    it('logs a warning and returns [] when stored metadata is not valid JSON', () => {
      localStorage.setItem('idleRpg_metadata', '{nope');
      const warn = spyOn(console, 'warn');
      expect(svc.getAllSaveMetadata()).toEqual([]);
      expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/not valid JSON/), jasmine.any(Error));
    });

    it('warns and emits saveError$ when the restored backup cannot be written back', () => {
      svc.save(0);
      svc.data = makeSave({ gold: 99 });
      svc.save(0);
      localStorage.setItem('idleRpg_save_0', '{broken');
      const real = Storage.prototype.setItem;
      spyOn(Storage.prototype, 'setItem').and.callFake(function (this: Storage, k: string, v: string) {
        if (k === 'idleRpg_save_0') throw new DOMException('full', 'QuotaExceededError');
        return real.call(this, k, v);
      });
      const warn = spyOn(console, 'warn');
      const errors: string[] = [];
      svc.saveError$.subscribe(m => errors.push(m));
      expect(svc.load(0)?.gold).toBe(50);
      expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/could not write restored backup/), jasmine.any(DOMException));
      expect(errors.length).toBe(1);
    });

    it('loads an old save that still carries a loadouts array and keeps the rest intact', () => {
      const old = { ...makeSave({ gold: 321 }), loadouts: [{ id: 0, name: 'old' }] };
      localStorage.setItem('idleRpg_save_0', JSON.stringify(old));
      const loaded = svc.load(0);
      expect(loaded).not.toBeNull();
      expect(loaded?.gold).toBe(321);
      expect(loaded?.player.level).toBe(7);
      expect(svc.isCorrupt(0)).toBe(false);
    });

    it('marks the slot corrupt when neither save nor backup is readable', () => {
      svc.save(0);
      localStorage.setItem('idleRpg_save_0', '{broken');
      localStorage.setItem('idleRpg_save_0_backup', 'nope');
      expect(svc.load(0)).toBeNull();
      expect(svc.isCorrupt(0)).toBe(true);
    });

    it('treats a checksum mismatch as damage', () => {
      svc.save(0);
      const raw = JSON.parse(localStorage.getItem('idleRpg_save_0')!);
      raw.gold = 123456;
      localStorage.setItem('idleRpg_save_0', JSON.stringify(raw));
      expect(svc.load(0)).toBeNull();
      expect(svc.isCorrupt(0)).toBe(true);
    });

    it('migrateSave throws instead of returning an unmigrated blob when a step fails', () => {
      const bad = { version: 2, timestamp: 5, player: { level: 4 } };
      Object.defineProperty(bad, 'setTokens', { enumerable: true, get() { throw new Error('boom'); } });
      expect(() => migrateSave(bad)).toThrow();
    });
  });

  describe('import', () => {
    it('rejects text that is not JSON and leaves the slot alone', () => {
      svc.save(0);
      const before = localStorage.getItem('idleRpg_save_0');
      const res = svc.importSaveText('not json', 0);
      expect(res.ok).toBe(false);
      expect(localStorage.getItem('idleRpg_save_0')).toBe(before);
    });

    it('rejects a newer version', () => {
      const res = svc.importSaveText(JSON.stringify(makeSave({ version: CURRENT_VERSION + 1 })), 0);
      expect(res.ok).toBe(false);
      expect(svc.hasSave(0)).toBe(false);
    });

    it('rejects wrong-typed fields', () => {
      const patches: any[] = [{ gold: 'x' }, { relics: 'no' }, { bestiary: 'str' }, { totalKills: 'many' }, { researchUpgrades: [] }];
      for (const patch of patches) {
        const text = JSON.stringify({ ...makeSave(), ...patch });
        expect(svc.importSaveText(text, 0).ok).withContext(JSON.stringify(patch)).toBe(false);
      }
      expect(svc.hasSave(0)).toBe(false);
    });

    it('rejects a failed checksum', () => {
      svc.save(0);
      const raw = JSON.parse(localStorage.getItem('idleRpg_save_0')!);
      raw.gold = 1;
      const res = svc.importSaveText(JSON.stringify(raw), 1);
      expect(res.ok).toBe(false);
    });

    it('accepts an old partial save and migrates it', () => {
      const res = svc.importSaveText(JSON.stringify({ version: 1, timestamp: 3, player: { level: 5 } }), 1);
      expect(res.ok).toBe(true);
      const loaded = svc.load(1)!;
      expect(loaded.version).toBe(CURRENT_VERSION);
      expect(loaded.player.level).toBe(5);
    });

    it('accepts a valid save and round-trips it', () => {
      expect(svc.importSaveText(JSON.stringify(makeSave()), 3)).toEqual({ ok: true });
      expect(svc.load(3)?.totalKills).toBe(9);
    });

    it('checkImportText validates without writing (AUD-S4)', () => {
      expect(checkImportText('{"x":1}')).not.toBeNull();
      expect(checkImportText('not json')).toContain('not valid JSON');
      expect(checkImportText(JSON.stringify(makeSave()))).toBeNull();
      expect(svc.load(0)).toBeNull();
    });

    it('refuses oversized text and files before reading them', async () => {
      expect(svc.importSaveText(' '.repeat(MAX_IMPORT_BYTES + 1), 0).ok).toBe(false);
      const text = jasmine.createSpy('text');
      const big = { size: MAX_IMPORT_BYTES + 1, text } as unknown as File;
      const res = await svc.importSave(big, 0);
      expect(res.ok).toBe(false);
      expect(text).not.toHaveBeenCalled();
    });
  });

  describe('validateSaveShape', () => {
    it('accepts a normal save and rejects non-objects', () => {
      expect(validateSaveShape(makeSave())).toBeNull();
      expect(validateSaveShape(null)).not.toBeNull();
      expect(validateSaveShape([])).not.toBeNull();
      expect(validateSaveShape({ player: { level: 'x' } })).not.toBeNull();
    });
  });
});
