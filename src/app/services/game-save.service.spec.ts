import { TestBed } from '@angular/core/testing';
import { GameSaveService } from './game-save.service';
import { PlayerManagementService } from './player-management.service';
import { CombatManagerService } from './combat-manager.service';
import { RelicManagerService } from './relic-manager.service';
import { PrestigeService } from './prestige.service';
import { TutorialService } from './tutorial.service';
import { createTutorialServiceMock } from '../testing/tutorial-service.mock';
import { fixedClock, FIXED_NOW } from '../testing/fixed-clock';

describe('GameSaveService', () => {
  let failTutorialReset = false;
  let service: GameSaveService;
  let playerService: PlayerManagementService;

  beforeEach(() => {
    fixedClock.install();
    // Clear localStorage before each test
    localStorage.clear();

    failTutorialReset = false;
    const tutorialServiceMock: any = createTutorialServiceMock();
    const realStop = tutorialServiceMock.stopActiveTutorial;
    tutorialServiceMock.stopActiveTutorial = (...args: any[]) => {
      if (failTutorialReset) { failTutorialReset = false; throw new Error('boom'); }
      return realStop?.apply(tutorialServiceMock, args);
    };

    TestBed.configureTestingModule({
      providers: [
        GameSaveService,
        PlayerManagementService,
        CombatManagerService,
        RelicManagerService,
        PrestigeService,
        { provide: TutorialService, useValue: tutorialServiceMock }
      ]
    });

    service = TestBed.inject(GameSaveService);
    playerService = TestBed.inject(PlayerManagementService);
  });

  afterEach(() => {
    fixedClock.uninstall();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('Safe apply (malformed saves)', () => {
    const good = () => { service.save(0); return JSON.parse(localStorage.getItem('idleRpg_save_0')!); };

    it('records the class id in a written slot metadata', () => {
      service.save(1);
      expect(typeof service.getMetadata(1)?.classId).toBe('string');
    });

    it('refuses a malformed save and leaves the current character untouched', () => {
      playerService.player.level = 12;
      playerService.gold = 777;
      const bad = good();
      bad.gold = 'lots';
      bad.player.level = 99;
      const res = service.applySaveData(bad);
      expect(res.ok).toBe(false);
      expect(playerService.player.level).toBe(12);
      expect(playerService.gold).toBe(777);
    });

    it('refuses a damaged inventory item before changing anything', () => {
      playerService.gold = 321;
      const bad = good();
      bad.gold = 5;
      bad.player.inventory.slots = [{ slot: 'Head', item: { type: 'Armor', name: 'x', slot: 'Head', level: 'NaN' } }];
      const res = service.applySaveData(bad);
      expect(res.ok).toBe(false);
      expect(playerService.gold).toBe(321);
    });

    it('refuses non-array relics, non-object bestiary and bad vault data', () => {
      playerService.gold = 42;
      const patches: any[] = [{ relics: 'x' }, { bestiary: 'x' }, { researchUpgrades: 5 }, { setVault: 'x' }];
      for (const patch of patches) {
        const bad = { ...good(), gold: 1, ...patch };
        expect(service.applySaveData(bad).ok).withContext(JSON.stringify(patch)).toBe(false);
      }
      expect(playerService.gold).toBe(42);
    });

    it('restores the previous state when applying fails part-way', () => {
      playerService.player.level = 9;
      playerService.gold = 500;
      const data = good();
      data.gold = 1;
      data.player.level = 30;
      // Passes validation, then throws inside the apply after player and gold were overwritten.
      failTutorialReset = true;
      const res = service.applySaveData(data);
      expect(res.ok).toBe(false);
      expect(playerService.player.level).toBe(9);
      expect(playerService.gold).toBe(500);
    });

    it('clamps negative numbers instead of loading them', () => {
      const data = good();
      data.gold = -50;
      data.totalKills = -1;
      expect(service.applySaveData(data).ok).toBe(true);
      expect(playerService.gold).toBe(0);
    });

    it('applies a valid save and reports ok', () => {
      playerService.gold = 100;
      const data = good();
      playerService.gold = 5;
      expect(service.applySaveData(data)).toEqual({ ok: true });
      expect(playerService.gold).toBe(100);
    });
  });

  describe('Save functionality', () => {
    it('should save game state to localStorage', () => {
      const result = service.save(0);
      expect(result).toBe(true);
      expect(localStorage.getItem('idleRpg_save_0')).toBeTruthy();
    });

    it('should save player level and xp', () => {
      playerService.player.level = 10;
      playerService.player.xp = 500;

      service.save(0);
      const saved = service.load(0);

      expect(saved?.player.level).toBe(10);
      expect(saved?.player.xp).toBe(500);
    });

    it('should save gold amount', () => {
      playerService.gold = 1234;

      service.save(0);
      const saved = service.load(0);

      expect(saved?.gold).toBe(1234);
    });

    it('should save unlock states', () => {
      playerService.smithingUnlocked = true;
      playerService.relicsUnlocked = true;

      service.save(0);
      const saved = service.load(0);

      expect(saved?.smithingUnlocked).toBe(true);
      expect(saved?.relicsUnlocked).toBe(true);
    });

    it('should save bestiary data', () => {
      playerService.bestiary = { 'the Brutal': 5, 'of the Mind': 3 };
      playerService.highestMonsterLevelKilled = 25;

      service.save(0);
      const saved = service.load(0);

      expect(saved?.bestiary['the Brutal']).toBe(5);
      expect(saved?.bestiary['of the Mind']).toBe(3);
      expect(saved?.highestMonsterLevelKilled).toBe(25);
    });

    it('should include timestamp and version', () => {
      const beforeSave = Date.now();
      service.save(0);
      const saved = service.load(0);
      const afterSave = Date.now();

      expect(saved?.version).toBe(3);
      expect(saved?.timestamp).toBeGreaterThanOrEqual(beforeSave);
      expect(saved?.timestamp).toBeLessThanOrEqual(afterSave);
      expect(saved?.timestamp).toBe(FIXED_NOW.getTime());
    });
  });

  describe('Relic awakening persistence', () => {
    it('round-trips materials, awakening and the second slot; old saves default', () => {
      const relics = TestBed.inject(RelicManagerService);
      relics.restoreExtras(77, 3);
      const r5 = relics.getRelicsSync().find(r => r.id === 'r5')!;
      r5.ascended = true; r5.awakening = 4;
      relics.equipRelic('r1');
      relics.equipRelic('r2', 2);
      service.save(0);
      const saved = service.load(0)!;
      relics.resetRelics();
      service.applySaveData(saved);
      expect(relics.relicMaterials).toBe(77);
      expect(relics.getRelicsSync().find(r => r.id === 'r5')!.awakening).toBe(4);
      expect(relics.getEquipped2Sync()).toBe('r2');

      const old: any = { ...saved, relics: saved.relics.map((r: any) => { const { awakening, ...rest } = r; return rest; }) };
      delete old.relicMaterials; delete old.equippedRelicId2; delete old.highestReforgeRank;
      service.applySaveData(old);
      expect(relics.relicMaterials).toBe(0);
      expect(relics.getRelicsSync().find(r => r.id === 'r5')!.awakening).toBe(0);
      expect(relics.getEquipped2Sync()).toBeNull();
    });
  });

  describe('Load functionality', () => {
    it('warns and still applies when the pre-apply snapshot cannot be taken', () => {
      const data = (service as any).createSaveData();
      const boom = new Error('snapshot failed');
      spyOn(service as any, 'createSaveData').and.throwError(boom);
      const warn = spyOn(console, 'warn');
      const res = service.applySaveData(data);
      expect(res.ok).toBe(true);
      expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/could not snapshot/), boom);
    });

    it('should return null if no save exists', () => {
      const loaded = service.load(0);
      expect(loaded).toBeNull();
    });

    it('should load saved game state', () => {
      playerService.player.level = 15;
      service.save(0);

      const loaded = service.load(0);
      expect(loaded).toBeTruthy();
      expect(loaded?.player.level).toBe(15);
    });

    it('should apply loaded data to game state', () => {
      // Save initial state
      playerService.player.level = 20;
      playerService.gold = 5000;
      service.save(0);

      // Modify state
      playerService.player.level = 1;
      playerService.gold = 0;

      // Load and apply
      const saveData = service.load(0);
      if (saveData) {
        service.applySaveData(saveData);
      }

      expect(playerService.player.level).toBe(20);
      expect(playerService.gold).toBe(5000);
    });
  });

  describe('Multiple save slots', () => {
    it('should save to different slots independently', () => {
      playerService.player.level = 10;
      service.save(0);

      playerService.player.level = 20;
      service.save(1);

      const save0 = service.load(0);
      const save1 = service.load(1);

      expect(save0?.player.level).toBe(10);
      expect(save1?.player.level).toBe(20);
    });

    it('should delete specific save slot', () => {
      service.save(0);
      service.save(1);

      service.deleteSave(0);

      expect(service.hasSave(0)).toBe(false);
      expect(service.hasSave(1)).toBe(true);
    });
  });

  describe('Save metadata', () => {
    it('should track metadata for save slots', () => {
      playerService.player.level = 15;
      service.save(0);

      const metadata = service.getAllSaveMetadata();
      expect(metadata.length).toBe(1);
      expect(metadata[0].slot).toBe(0);
      expect(metadata[0].playerLevel).toBe(15);
    });

    it('should update metadata when overwriting save', () => {
      playerService.player.level = 10;
      service.save(0);

      playerService.player.level = 20;
      service.save(0);

      const metadata = service.getAllSaveMetadata();
      expect(metadata.length).toBe(1);
      expect(metadata[0].playerLevel).toBe(20);
    });
  });

  describe('Migration', () => {
    it('should migrate version 0 saves to version 1', () => {
      const oldSave = {
        version: 0,
        timestamp: Date.now(),
        player: { level: 10, xp: 100, skillPoints: 5, skills: [], inventory: {} },
        gold: 500,
        totalKills: 50,
        smithingUnlocked: true,
        relicsUnlocked: false,
        prestigeUnlocked: false,
        bestiary: {},
        // Missing highestMonsterLevelKilled (new in v1)
        relics: [],
        equippedRelicId: null,
        prestigePath: null,
        prestigeTierIndex: 0,
        prestigeXp: 0
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(oldSave));

      const loaded = service.load(0);

      expect(loaded?.version).toBe(3); // Should migrate to current version
      expect(loaded?.highestMonsterLevelKilled).toBe(0); // Default value
    });
  });

  describe('Data integrity', () => {
    it('should handle corrupted save gracefully', () => {
      localStorage.setItem('idleRpg_save_0', 'corrupted data {{{');

      const loaded = service.load(0);
      expect(loaded).toBeNull();
    });

    it('should handle missing fields in save data', () => {
      const incompleteSave = {
        version: 1,
        timestamp: Date.now(),
        player: { level: 5 } // Missing many fields
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(incompleteSave));

      const loaded = service.load(0);
      expect(loaded).toBeTruthy();
      expect(loaded?.player.level).toBe(5);
    });
  });

  describe('hasSave', () => {
    it('should return false for empty slot', () => {
      expect(service.hasSave(0)).toBe(false);
    });

    it('should return true for occupied slot', () => {
      service.save(0);
      expect(service.hasSave(0)).toBe(true);
    });
  });

  describe('Set Vault Save/Load', () => {
    it('should save empty vault', () => {
      service.save(0);
      const saved = service.load(0);

      expect(saved?.setVault).toBeDefined();
      expect((saved?.setVault as { sets: unknown }).sets).toEqual({});
    });

    it('should save and load vault with set items', () => {
      // Add a set item to the vault
      const testItem = playerService.player.inventorySet.slots.get('Main Hand');
      if (testItem) {
        testItem.setId = 'test_set';
        testItem.setName = 'Test Set';
        testItem.level = 25;

        // Import vault functions
        const { addOrUpgradeSetItem } = require('../models/set-vault.model');
        addOrUpgradeSetItem(playerService.setVault, testItem);
      }

      service.save(0);

      // Clear vault and reload
      const { createEmptyVault } = require('../models/set-vault.model');
      playerService.setVault = createEmptyVault();

      service.applySaveData(service.load(0)!);

      // Verify vault was restored
      const { getSetItem } = require('../models/set-vault.model');
      const restoredItem = getSetItem(playerService.setVault, 'test_set', 'Main Hand');

      expect(restoredItem).toBeTruthy();
      expect(restoredItem?.level).toBe(25);
      expect(restoredItem?.setId).toBe('test_set');
    });

    it('should preserve vault across multiple save/load cycles', () => {
      const { addOrUpgradeSetItem, getSetItem } = require('../models/set-vault.model');

      // Add item and save
      const item1 = playerService.player.inventorySet.slots.get('Main Hand');
      if (item1) {
        item1.setId = 'set1';
        item1.level = 10;
        addOrUpgradeSetItem(playerService.setVault, item1);
      }

      service.save(1);

      // Add another item and save again
      const item2 = playerService.player.inventorySet.slots.get('Main Hand');
      if (item2) {
        item2.setId = 'set2';
        item2.level = 20;
        addOrUpgradeSetItem(playerService.setVault, item2);
      }

      service.save(1);

      // Load and verify both items
      service.applySaveData(service.load(1)!);

      const restored1 = getSetItem(playerService.setVault, 'set1', 'Main Hand');
      const restored2 = getSetItem(playerService.setVault, 'set2', 'Main Hand');

      expect(restored1?.level).toBe(10);
      expect(restored2?.level).toBe(20);
    });

    it('should handle vault upgrades correctly', () => {
      const { addOrUpgradeSetItem, getSetItem } = require('../models/set-vault.model');

      // Add item at level 10
      const item = playerService.player.inventorySet.slots.get('Main Hand');
      if (item) {
        item.setId = 'upgrade_set';
        item.level = 10;
        addOrUpgradeSetItem(playerService.setVault, item);
      }

      service.save(2);

      // Upgrade to level 20
      if (item) {
        item.level = 20;
        addOrUpgradeSetItem(playerService.setVault, item);
      }

      service.save(2);
      service.applySaveData(service.load(2)!);

      const restored = getSetItem(playerService.setVault, 'upgrade_set', 'Main Hand');
      expect(restored?.level).toBe(20); // Should have the upgraded level
    });
  });
});

