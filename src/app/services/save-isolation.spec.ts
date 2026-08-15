import { TestBed } from '@angular/core/testing';
import { GameSaveService } from './game-save.service';
import { PlayerManagementService } from './player-management.service';
import { RelicManagerService } from './relic-manager.service';
import { PrestigeService } from './prestige.service';
import { TutorialService } from './tutorial.service';
import { FeatureUnlockService } from './feature-unlock.service';
import { RunHistoryService } from './run-history.service';
import { EncounterService } from './encounter.service';
import { CombatManagerService } from './combat-manager.service';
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
      version: 2,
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
});
