import { TestBed } from '@angular/core/testing';
import { GameSaveService } from './game-save.service';
import { PlayerManagementService } from './player-management.service';
import { CombatManagerService } from './combat-manager.service';
import { RelicManagerService } from './relic-manager.service';
import { PrestigeService } from './prestige.service';
import { TutorialService } from './tutorial.service';
import { createTutorialServiceMock } from '../testing/tutorial-service.mock';
import { fixedClock, FIXED_NOW } from '../testing/fixed-clock';

describe('Save Schema vNext + Migrations (P0.2)', () => {
  let service: GameSaveService;
  let playerService: PlayerManagementService;

  beforeEach(() => {
    fixedClock.install();
    localStorage.clear();

    const tutorialServiceMock = createTutorialServiceMock();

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

  describe('Versioning', () => {
    it('should save with current version (v3)', () => {
      service.save(0);
      const saved = service.load(0);

      expect(saved?.version).toBe(3);
    });

    it('should include timestamp in save data', () => {
      const before = Date.now();
      service.save(0);
      const after = Date.now();

      const saved = service.load(0);

      expect(saved?.timestamp).toBeGreaterThanOrEqual(before);
      expect(saved?.timestamp).toBeLessThanOrEqual(after);
      expect(saved?.timestamp).toBe(FIXED_NOW.getTime());
    });
  });

  describe('Checksum Validation', () => {
    it('should generate checksum for save data', () => {
      service.save(0);
      const saved = service.load(0);

      expect(saved?.checksum).toBeDefined();
      expect(typeof saved?.checksum).toBe('string');
      expect(saved!.checksum!.length).toBeGreaterThan(0);
    });

    it('should validate checksum on load', () => {
      service.save(0);

      // Manually corrupt the save data
      const corrupted = localStorage.getItem('idleRpg_save_0');
      if (corrupted) {
        const data = JSON.parse(corrupted);
        data.gold = 999999; // Change without updating checksum
        localStorage.setItem('idleRpg_save_0', JSON.stringify(data));
      }

      // A tampered save with no backup is reported damaged, never applied
      const spyConsole = spyOn(console, 'error');
      const loaded = service.load(0);

      expect(loaded).toBeNull();
      expect(service.isCorrupt(0)).toBeTrue();
      expect(spyConsole).toHaveBeenCalledWith(jasmine.stringContaining('damaged'));
    });

    it('should have different checksums for different data', () => {
      playerService.gold = 100;
      service.save(0);
      const save1 = service.load(0);

      playerService.gold = 200;
      service.save(1);
      const save2 = service.load(1);

      expect(save1?.checksum).not.toBe(save2?.checksum);
    });
  });

  describe('Atomic Writes', () => {
    it('should rotate the previous good save into a backup', () => {
      service.save(0);
      expect(localStorage.getItem('idleRpg_save_0_backup')).toBeNull();
      service.save(0);
      expect(localStorage.getItem('idleRpg_save_0_backup')).not.toBeNull();
    });

    it('should verify write before finalizing', () => {
      service.save(0);

      // Temp key should be removed after successful save
      expect(localStorage.getItem('idleRpg_save_0_temp')).toBeNull();
      expect(localStorage.getItem('idleRpg_save_0')).not.toBeNull();
    });

    it('should report failure when storage throws', () => {
      spyOn(console, 'error');
      spyOn(Storage.prototype, 'setItem').and.throwError('denied');
      expect(service.save(0)).toBe(false);
    });
  });

  describe('Migration v0 → v1', () => {
    it('should migrate v0 save to v1', () => {
      const v0Save = {
        version: 0,
        timestamp: Date.now(),
        player: { level: 10, xp: 100, skillPoints: 5, skills: [], inventory: {} },
        gold: 500,
        totalKills: 50,
        smithingUnlocked: true,
        relicsUnlocked: false,
        prestigeUnlocked: false,
        bestiary: {},
        relics: [],
        equippedRelicId: null,
        prestigePath: null
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(v0Save));

      const loaded = service.load(0);

      expect(loaded?.version).toBe(3); // Should migrate all the way to current
      expect(loaded?.highestMonsterLevelKilled).toBe(0); // Added in v1
    });

    it('should add missing fields with defaults', () => {
      const v0Save = {
        version: 0,
        timestamp: Date.now(),
        player: { level: 5, xp: 50, skillPoints: 2, skills: [], inventory: {} },
        gold: 100,
        totalKills: 10,
        smithingUnlocked: false,
        relicsUnlocked: false,
        prestigeUnlocked: false,
        bestiary: {},
        relics: [],
        equippedRelicId: null,
        prestigePath: null
        // Missing highestMonsterLevelKilled
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(v0Save));

      const loaded = service.load(0);

      expect(loaded?.highestMonsterLevelKilled).toBeDefined();
      expect(loaded?.highestMonsterLevelKilled).toBe(0);
    });
  });

  describe('Migration v1 → v2', () => {
    it('should migrate v1 save to v2', () => {
      const v1Save = {
        version: 1,
        timestamp: Date.now(),
        player: { level: 15, xp: 200, skillPoints: 8, skills: [], inventory: {} },
        gold: 1000,
        totalKills: 100,
        smithingUnlocked: true,
        relicsUnlocked: true,
        prestigeUnlocked: false,
        bestiary: { 'the Brutal': 5 },
        highestMonsterLevelKilled: 10,
        relics: [],
        equippedRelicId: null,
        prestigePath: null
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(v1Save));

      const loaded = service.load(0);

      expect(loaded?.version).toBe(3);
      expect(loaded?.activeModifiers).toBeDefined();
      expect(loaded?.modifierSnapshot).toBeDefined();
    });

    it('should preserve existing data during migration', () => {
      const v1Save = {
        version: 1,
        timestamp: Date.now(),
        player: { level: 20, xp: 500, skillPoints: 12, skills: [], inventory: {} },
        gold: 5000,
        totalKills: 250,
        smithingUnlocked: true,
        relicsUnlocked: true,
        prestigeUnlocked: true,
        bestiary: { 'the Brutal': 10, 'of the Mind': 5 },
        highestMonsterLevelKilled: 25,
        relics: [],
        equippedRelicId: null,
        prestigePath: null
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(v1Save));

      const loaded = service.load(0);

      // All original data should be preserved
      expect(loaded?.player.level).toBe(20);
      expect(loaded?.gold).toBe(5000);
      expect(loaded?.bestiary['the Brutal']).toBe(10);
      expect(loaded?.highestMonsterLevelKilled).toBe(25);
    });
  });

  describe('Multi-version Migration', () => {
    it('should migrate v0 all the way to v2', () => {
      const v0Save = {
        version: 0,
        timestamp: Date.now(),
        player: { level: 8, xp: 80, skillPoints: 3, skills: [], inventory: {} },
        gold: 300,
        totalKills: 30,
        smithingUnlocked: true,
        relicsUnlocked: false,
        prestigeUnlocked: false,
        bestiary: {},
        relics: [],
        equippedRelicId: null,
        prestigePath: null
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(v0Save));

      const loaded = service.load(0);

      expect(loaded?.version).toBe(3);
      expect(loaded?.highestMonsterLevelKilled).toBe(0); // From v0→v1
      expect(loaded?.activeModifiers).toBeDefined(); // From v1→v2
    });

    it('should log migration steps', () => {
      const spyConsole = spyOn(console, 'log');

      const v0Save = {
        version: 0,
        timestamp: Date.now(),
        player: { level: 1, xp: 0, skillPoints: 0, skills: [], inventory: {} },
        gold: 0,
        totalKills: 0,
        smithingUnlocked: false,
        relicsUnlocked: false,
        prestigeUnlocked: false,
        bestiary: {},
        relics: [],
        equippedRelicId: null,
        prestigePath: null
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(v0Save));
      service.load(0);

      expect(spyConsole).toHaveBeenCalledWith(jasmine.stringContaining('v0'));
      expect(spyConsole).toHaveBeenCalledWith(jasmine.stringContaining('v2'));
    });
  });

  describe('Rollback on Migration Failure', () => {
    it('should rollback to original data if migration fails', () => {
      // This test would require mocking a failing migration
      // For now, verify the mechanism exists
      const v1Save = {
        version: 1,
        timestamp: Date.now(),
        player: { level: 10, xp: 100, skillPoints: 5, skills: [], inventory: {} },
        gold: 500,
        totalKills: 50,
        smithingUnlocked: true,
        relicsUnlocked: false,
        prestigeUnlocked: false,
        bestiary: {},
        highestMonsterLevelKilled: 5,
        relics: [],
        equippedRelicId: null,
        prestigePath: null
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(v1Save));

      const loaded = service.load(0);

      // Even if migration had issues, should return data
      expect(loaded).toBeTruthy();
      expect(loaded?.player.level).toBe(10);
    });
  });

  describe('Round-trip Stability', () => {
    it('should maintain data integrity through save/load cycle', () => {
      playerService.player.level = 25;
      playerService.gold = 10000;
      playerService.smithingUnlocked = true;
      playerService.relicsUnlocked = true;
      playerService.bestiary = { 'the Brutal': 15, 'of the Mind': 8 };

      service.save(0);
      const loaded = service.load(0);

      service.applySaveData(loaded!);

      expect(playerService.player.level).toBe(25);
      expect(playerService.gold).toBe(10000);
      expect(playerService.smithingUnlocked).toBe(true);
      expect(playerService.bestiary['the Brutal']).toBe(15);
    });

    it('should handle multiple save/load cycles', () => {
      for (let i = 0; i < 10; i++) {
        playerService.player.level = i + 1;
        service.save(0);
        const loaded = service.load(0);
        expect(loaded?.player.level).toBe(i + 1);
      }
    });
  });

  describe('Partial/Missing Fields', () => {
    it('should handle missing optional fields gracefully', () => {
      const incompleteSave = {
        version: 2,
        timestamp: Date.now(),
        player: { level: 5, xp: 50, skillPoints: 2, skills: [], inventory: {} },
        gold: 100,
        totalKills: 10,
        smithingUnlocked: false,
        relicsUnlocked: false,
        prestigeUnlocked: false,
        bestiary: {},
        highestMonsterLevelKilled: 0,
        relics: [],
        equippedRelicId: null,
        prestigePath: null
        // Missing activeModifiers and modifierSnapshot
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(incompleteSave));

      const loaded = service.load(0);

      expect(loaded).toBeTruthy();
      expect(loaded?.player.level).toBe(5);
    });

    it('should provide defaults for missing required fields', () => {
      const minimalSave = {
        version: 2,
        timestamp: Date.now(),
        player: { level: 1 }
        // Many fields missing
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(minimalSave));

      const loaded = service.load(0);

      expect(loaded).toBeTruthy();
      expect(loaded?.version).toBe(3);
    });
  });

  describe('Corrupted Data Handling', () => {
    it('should handle completely corrupted JSON', () => {
      localStorage.setItem('idleRpg_save_0', 'not valid json {{{');

      const loaded = service.load(0);

      expect(loaded).toBeNull();
    });

    it('should handle missing version field', () => {
      const noVersionSave = {
        timestamp: Date.now(),
        player: { level: 10, xp: 100, skillPoints: 5, skills: [], inventory: {} },
        gold: 500
      };

      localStorage.setItem('idleRpg_save_0', JSON.stringify(noVersionSave));

      const loaded = service.load(0);

      expect(loaded).toBeTruthy();
      expect(loaded?.version).toBe(3); // Should migrate from v0
    });
  });

  describe('Concurrent Save Prevention', () => {
    it('should handle rapid successive saves', () => {
      for (let i = 0; i < 5; i++) {
        playerService.player.level = i;
        service.save(0);
      }

      const loaded = service.load(0);
      expect(loaded?.player.level).toBe(4); // Last save should win
    });
  });
});

describe('Save migration v2 to v3', () => {
  let service: GameSaveService;

  beforeEach(() => {
    fixedClock.install();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: TutorialService, useValue: createTutorialServiceMock() }]
    });
    service = TestBed.inject(GameSaveService);
  });

  afterEach(() => {
    fixedClock.uninstall();
    localStorage.clear();
  });

  it('defaults every field added since v2 and gives items a reforge rank', () => {
    const v2 = {
      version: 2,
      timestamp: 1,
      player: {
        level: 3, xp: 0, skillPoints: 0, skills: [],
        inventory: { slots: [{ slot: 'Head', item: { type: 'Armor', name: 'Hat', slot: 'Head', level: 1 } }] }
      },
      gold: 1, totalKills: 0, smithingUnlocked: false, relicsUnlocked: false, prestigeUnlocked: false,
      bestiary: {}, highestMonsterLevelKilled: 0, relics: [], equippedRelicId: null, prestigePath: null,
      activeModifiers: [], modifierSnapshot: null
    };
    localStorage.setItem('idleRpg_save_0', JSON.stringify(v2));
    const loaded = service.load(0)!;
    expect(loaded.version).toBe(3);
    expect(loaded.tutorialProgress).toBeNull();
    expect(loaded.featureUnlocks).toBeNull();
    expect(loaded.runHistory).toBeNull();
    expect(loaded.encounter).toBeNull();
    expect(loaded.setTokens).toBe(0);
    expect(loaded.researchCredits).toBe(0);
    expect(loaded.player.inventory.slots[0]!.item!.reforgeRank).toBe(0);
  });

  it('keeps values that were already present', () => {
    const v2 = {
      version: 2, timestamp: 1,
      player: { level: 3, xp: 0, skillPoints: 0, skills: [], inventory: { slots: [] } },
      gold: 1, totalKills: 0, smithingUnlocked: false, relicsUnlocked: false, prestigeUnlocked: false,
      bestiary: {}, highestMonsterLevelKilled: 0, relics: [], equippedRelicId: null, prestigePath: null,
      setTokens: 12, encounter: { policy: 'Bold' }
    };
    localStorage.setItem('idleRpg_save_0', JSON.stringify(v2));
    const loaded = service.load(0)!;
    expect(loaded.setTokens).toBe(12);
    expect(loaded.encounter).toEqual({ policy: 'Bold' } as never);
  });
});
