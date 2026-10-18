import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ItemGeneratorService } from './item-generator.service';
import { GameSaveService } from './game-save.service';
import { PlayerManagementService } from './player-management.service';
import { RelicManagerService } from './relic-manager.service';
import { PrestigeService } from './prestige.service';
import { TutorialService } from './tutorial.service';
import { FeatureUnlockService } from './feature-unlock.service';
import { RunHistoryService } from './run-history.service';
import { EncounterService } from './encounter.service';
import { CombatManagerService } from './combat-manager.service';
import { OfflineProgressService } from './offline-progress.service';
import { SaveData } from './save-load.service';
import { createTutorialServiceMock } from '../testing/tutorial-service.mock';

/**
 * Save-slot isolation.
 *
 * Every progression service in this app is `providedIn: 'root'`, so its state outlives a
 * slot change. Loading a save that lacks a given subsystem must *reset* that subsystem,
 * not leave the previous character's progress in place.
 *
 * This kept going wrong the same way: `if (saveData.x) restore(x)` with no `else`.
 * Relic levels, prestige tiers and the Player's cached bonus blocks all leaked between
 * characters that way. These tests pin each one.
 */
describe('Save slot isolation', () => {
  let gameSave: GameSaveService;
  let players: PlayerManagementService;
  let relics: RelicManagerService;
  let prestige: PrestigeService;
  let features: FeatureUnlockService;
  let runHistory: RunHistoryService;
  let encounters: EncounterService;
  let combat: CombatManagerService;

  /** A save for a brand-new character: no relics, no prestige, nothing earned. */
  function freshSave(): SaveData {
    return {
      version: 3,
      timestamp: 1,
      player: { level: 1, xp: 0, skillPoints: 0, skills: [], inventory: { slots: [] } },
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
      setTokens: 0,
      researchCredits: 0,
      researchUpgrades: { combatMastery: 0, defensiveTraining: 0, treasureHunter: 0, quickLearner: 0 },
      setVault: { collectedSets: [], setItems: {} },
      loadouts: [],
      activeModifiers: [],
      modifierSnapshot: null
    };
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: TutorialService, useValue: createTutorialServiceMock() }
      ]
    });

    gameSave = TestBed.inject(GameSaveService);
    players = TestBed.inject(PlayerManagementService);
    relics = TestBed.inject(RelicManagerService);
    prestige = TestBed.inject(PrestigeService);
    features = TestBed.inject(FeatureUnlockService);
    runHistory = TestBed.inject(RunHistoryService);
    encounters = TestBed.inject(EncounterService);
    combat = TestBed.inject(CombatManagerService);
    combat.isPaused = true;
  });

  afterEach(() => {
    combat.destroy();
  });

  it('resets relic levels when loading a character that has none', () => {
    // Simulate a well-developed character.
    relics.getRelicsSync().forEach(relic => {
      relic.level = 40;
      relic.xp = 500;
      relic.ascended = true;
    });

    gameSave.applySaveData(freshSave());

    relics.getRelicsSync().forEach(relic => {
      expect(relic.level).withContext(`${relic.name} level`).toBe(1);
      expect(relic.xp).withContext(`${relic.name} xp`).toBe(0);
      expect(relic.ascended).withContext(`${relic.name} ascended`).toBe(false);
    });
  });

  it('unequips the previous character relic', () => {
    const first = relics.getRelicsSync()[0];
    relics.equipRelic(first.id);
    expect(relics.getEquippedSync()).toBe(first.id);

    gameSave.applySaveData(freshSave());

    expect(relics.getEquippedSync()).toBeNull();
  });

  it('resets prestige XP and tiers when loading a character that has none', () => {
    features.unlockAll(); // Q-16 (b): prestige XP accrues only after the unlock
    prestige.addXp(5000);
    expect(prestige.availableXP).toBeGreaterThan(0);

    gameSave.applySaveData(freshSave());

    expect(prestige.availableXP).toBe(0);
    prestige.getPaths().forEach(path => {
      expect(path.xpSpent).withContext(`${path.name} xpSpent`).toBe(0);
      expect(path.tierIndex).withContext(`${path.name} tierIndex`).toBe(0);
    });
  });

  it('clears the previous character cached stat bonuses', () => {
    const player = players.player;
    player.bestiaryBonuses = { Strength: { flat: 999, percent: 5 } };
    player.relicBonuses = { Armor: { flat: 999, percent: 5 } };
    player.prestigeBonuses = { Agility: { flat: 999, percent: 5 } };

    gameSave.applySaveData(freshSave());

    // updateAllBonuses() recomputes from scratch; nothing should carry the 999s.
    expect(players.player.bestiaryBonuses['Strength']?.flat ?? 0).toBe(0);
    expect(players.player.relicBonuses['Armor']?.flat ?? 0).toBe(0);
    expect(players.player.prestigeBonuses['Agility']?.flat ?? 0).toBe(0);
  });

  it('resets feature unlocks when loading a character that has none', () => {
    features.unlockAll();
    expect(features.isUnlocked('prestige')).toBe(true);

    gameSave.applySaveData(freshSave());

    expect(features.isUnlocked('smithing')).toBe(false);
    expect(features.isUnlocked('prestige')).toBe(false);
  });

  it('resets run history when loading a character that has none', () => {
    runHistory.startRun(1, 100, 'Common');
    runHistory.recordKill(5);
    runHistory.completeRun();
    expect(runHistory.getHistoryValue().length).toBe(1);

    gameSave.applySaveData(freshSave());

    expect(runHistory.getHistoryValue()).toEqual([]);
    expect(runHistory.bestPeakLevel).toBe(0);
  });

  it('resets the risk policy when loading a character that has none', () => {
    encounters.setPolicy('Reckless');

    gameSave.applySaveData(freshSave());

    expect(encounters.policy).toBe('Balanced');
    expect(encounters.deathStreak).toBe(0);
  });

  it('round-trips boss bookkeeping, retention and the offline snapshot', () => {
    combat.bossFirstClears = [25, 50];
    combat.bossesClearedThisRun = [25];
    const offline = TestBed.inject(OfflineProgressService);
    offline.rates = { kills: 1, gold: 2, xp: 3, credits: 4 };
    const data = (gameSave as any).createSaveData();
    expect(data.bossFirstClears).toEqual([25, 50]);
    expect(data.bossesClearedThisRun).toEqual([25]);
    expect(data.retention.bounties).toBeDefined();
    expect(data.offline.rates).toEqual({ kills: 1, gold: 2, xp: 3, credits: 4 });

    combat.bossFirstClears = [];
    combat.bossesClearedThisRun = [];
    offline.rates = null;
    gameSave.applySaveData(JSON.parse(JSON.stringify(data)));
    expect(combat.bossFirstClears).toEqual([25, 50]);
    expect(combat.bossesClearedThisRun).toEqual([25]);
    expect(offline.rates as any).toEqual({ kills: 1, gold: 2, xp: 3, credits: 4 });
  });

  it('defaults the new fields when an old save lacks them', () => {
    combat.bossFirstClears = [25];
    combat.bossesClearedThisRun = [25];
    const offline = TestBed.inject(OfflineProgressService);
    offline.rates = { kills: 1, gold: 1, xp: 1, credits: 1 };
    gameSave.applySaveData(freshSave());
    expect(combat.bossFirstClears).toEqual([]);
    expect(combat.bossesClearedThisRun).toEqual([]);
    expect(offline.rates).toBeNull();
  });

  it('resets gold, kills and currencies', () => {
    players.gold = 50_000;
    players.setTokens = 99;
    players.researchCredits = 1234;
    combat.totalKills = 4321;

    gameSave.applySaveData(freshSave());

    expect(players.gold).toBe(0);
    expect(players.setTokens).toBe(0);
    expect(players.researchCredits).toBe(0);
    expect(combat.totalKills).toBe(0);
  });

  it('restores saved relic levels and ascension rather than always wiping them', () => {
    const save = freshSave();
    const relicId = relics.getRelicsSync()[0].id;
    save.relics = [{ id: relicId, name: 'x', level: 22, xp: 7, xpToNext: 99, ascended: true }];

    gameSave.applySaveData(save);

    const restored = relics.getRelicsSync().find(r => r.id === relicId)!;
    expect(restored.level).toBe(22);
    expect(restored.xp).toBe(7);
    expect(restored.ascended).toBe(true);
  });

  it('restores the equipped relic', () => {
    const save = freshSave();
    // An ascended relic cannot be equipped - ascension frees the slot - so the saved
    // equipped relic is necessarily a non-ascended one.
    const relicId = relics.getRelicsSync()[1].id;
    save.relics = [{ id: relicId, name: 'x', level: 12, xp: 3, xpToNext: 99, ascended: false }];
    save.equippedRelicId = relicId;

    gameSave.applySaveData(save);

    expect(relics.getEquippedSync()).toBe(relicId);
  });

  describe('Persistence hardening', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => localStorage.clear());

    it('clears equipment slots before restoring', () => {
      const gen = TestBed.inject(ItemGeneratorService);
      const inv = players.player.inventorySet;
      inv.slots.set('Head', gen.generateItem(5, 'Rare', 'Head'));
      gameSave.applySaveData(freshSave());
      expect(inv.slots.get('Head')).toBeFalsy();
    });

    it('resets tokens, credits, upgrades and vault when the save lacks them', () => {
      players.setTokens = 7;
      players.researchCredits = 9;
      players.researchUpgrades = { combatMastery: 3 } as any;
      players.setVault.sets['x'] = {};
      const save: any = freshSave();
      delete save.setTokens;
      delete save.researchCredits;
      delete save.researchUpgrades;
      delete save.setVault;
      gameSave.applySaveData(save);
      expect(players.setTokens).toBe(0);
      expect(players.researchCredits).toBe(0);
      expect(players.researchUpgrades['combatMastery']).toBe(0);
      expect(Object.keys(players.setVault.sets).length).toBe(0);
    });

    it('round-trips per-creature bestiary kills and clears them on a new game', () => {
      players.restoreBestiaryState({ creatureKills: { 'Timber Wolf': 7 } });
      const save = (gameSave as any).createSaveData();
      players.restoreBestiaryState(undefined);
      gameSave.applySaveData(save);
      expect(players.getCreatureKills('Timber Wolf')).toBe(7);
      gameSave.resetToNewGame();
      expect(players.getCreatureKills('Timber Wolf')).toBe(0);
    });

    it('round-trips the class and skill levels', () => {
      players.selectClass('rogue');
      const save = freshSave();
      save.player.classState = { classId: 'rogue', skillLevels: { backstab: 4 } };
      players.selectClass('warrior');
      gameSave.applySaveData(save);
      expect(players.player.classId).toBe('rogue');
      expect(players.getClassState().skillLevels['backstab']).toBe(4);
    });

    it('refunds points spent in the old skill list for saves without a class', () => {
      const save = freshSave();
      save.player.skillPoints = 2;
      save.player.skills = [{ name: 'Smite', level: 4 }, { name: 'Keen Eye', level: 1 }];
      delete save.player.classState;
      gameSave.applySaveData(save);
      expect(players.player.classId).toBe('warrior');
      expect(players.player.skillPoints).toBe(5);
    });

    it('keeps a backup of the previous good save', () => {
      players.gold = 111;
      gameSave.save(0);
      players.gold = 222;
      gameSave.save(0);
      expect(localStorage.getItem('idleRpg_save_0_backup')).toBeTruthy();
      expect(gameSave.hasBackup(0)).toBeTrue();
    });

    it('falls back to the backup on a checksum mismatch', () => {
      players.gold = 111;
      gameSave.save(0);
      players.gold = 222;
      gameSave.save(0);
      const main = JSON.parse(localStorage.getItem('idleRpg_save_0')!);
      main.gold = 999999; // tamper without fixing the checksum
      localStorage.setItem('idleRpg_save_0', JSON.stringify(main));
      expect(gameSave.load(0)?.gold).toBe(111);
    });

    it('falls back to the backup when the save does not parse', () => {
      players.gold = 111;
      gameSave.save(0);
      gameSave.save(0);
      localStorage.setItem('idleRpg_save_0', '{not json');
      expect(gameSave.load(0)?.gold).toBe(111);
    });

    it('marks the slot corrupt when save and backup are both bad', () => {
      gameSave.save(0);
      gameSave.save(0);
      localStorage.setItem('idleRpg_save_0', '{bad');
      localStorage.setItem('idleRpg_save_0_backup', '{bad');
      expect(gameSave.load(0)).toBeNull();
      expect(gameSave.isCorrupt(0)).toBeTrue();
      expect(gameSave.getMetadata(0)?.corrupt).toBeTrue();
    });

    it('restoreBackup replaces a damaged main save', () => {
      players.gold = 5;
      gameSave.save(0);
      gameSave.save(0);
      localStorage.setItem('idleRpg_save_0', '{bad');
      expect(gameSave.restoreBackup(0)).toBeTrue();
      expect(gameSave.load(0)?.gold).toBe(5);
    });

    it('import rejects bad input before writing anything', () => {
      gameSave.save(0);
      const before = localStorage.getItem('idleRpg_save_0');
      const metaBefore = localStorage.getItem('idleRpg_metadata');

      expect(gameSave.importSaveText('not json', 0).ok).toBeFalse();
      expect(gameSave.importSaveText('{"gold":5}', 0).ok).toBeFalse();
      expect(gameSave.importSaveText('{"player":{"level":"x"}}', 0).ok).toBeFalse();

      const tampered = JSON.parse(before!);
      tampered.gold = 424242;
      const result = gameSave.importSaveText(JSON.stringify(tampered), 0);
      expect(result.ok).toBeFalse();
      expect(result.ok ? '' : result.error).toContain('integrity');

      expect(localStorage.getItem('idleRpg_save_0')).toBe(before);
      expect(localStorage.getItem('idleRpg_metadata')).toBe(metaBefore);
      expect(localStorage.getItem('idleRpg_save_0_backup')).toBeNull();
    });

    it('import accepts a valid exported save into another slot', () => {
      players.gold = 77;
      gameSave.save(0);
      const text = gameSave.getExportText(0)!;
      expect(gameSave.importSaveText(text, 2).ok).toBeTrue();
      expect(gameSave.load(2)?.gold).toBe(77);
    });

    it('reports write failures on saveError$', () => {
      const messages: string[] = [];
      gameSave.saveError$.subscribe(m => messages.push(m));
      spyOn(Storage.prototype, 'setItem').and.callFake(() => {
        const e = new Error('full');
        e.name = 'QuotaExceededError';
        throw e;
      });
      expect(gameSave.save(0)).toBeFalse();
      expect(messages.length).toBe(1);
      expect(messages[0]).toContain('storage is full');
    });

    it('throttles requestSave to one write per 5s and flush writes now', fakeAsync(() => {
      const spy = spyOn(gameSave, 'save').and.returnValue(true);
      gameSave.setActiveSlot(0);
      gameSave.requestSave();
      gameSave.requestSave();
      gameSave.requestSave();
      expect(spy).toHaveBeenCalledTimes(1); // leading write only
      tick(4999);
      expect(spy).toHaveBeenCalledTimes(1);
      tick(1);
      expect(spy).toHaveBeenCalledTimes(2); // single trailing write
      tick(20000);
      expect(spy).toHaveBeenCalledTimes(2);
      gameSave.requestSave(); // quiet period: writes at once
      expect(spy).toHaveBeenCalledTimes(3);
      gameSave.requestSave(); // queued
      gameSave.flush();
      expect(spy).toHaveBeenCalledTimes(4);
      tick(10000);
      expect(spy).toHaveBeenCalledTimes(4); // flush cancelled the queued write
    }));

    it('pauses saving and emits conflict$ when another tab writes the active slot', () => {
      gameSave.save(0);
      const messages: string[] = [];
      gameSave.conflict$.subscribe(m => messages.push(m));
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'idleRpg_save_0',
        newValue: JSON.stringify({ tabId: 'some-other-tab' })
      }));
      expect(messages.length).toBe(1);
      expect(gameSave.hasConflict()).toBeTrue();
      expect(gameSave.save(0)).toBeFalse();
      gameSave.resolveConflictOverwrite();
      expect(gameSave.save(0)).toBeTrue();
    });

    it('ignores storage events from its own writes and other slots', () => {
      gameSave.save(0);
      const own = JSON.parse(localStorage.getItem('idleRpg_save_0')!);
      window.dispatchEvent(new StorageEvent('storage', { key: 'idleRpg_save_0', newValue: JSON.stringify(own) }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'idleRpg_save_3', newValue: '{"tabId":"zzz"}' }));
      expect(gameSave.hasConflict()).toBeFalse();
    });
  });
});
