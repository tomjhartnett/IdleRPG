import { TestBed } from '@angular/core/testing';
import { CombatManagerService } from './combat-manager.service';
import { PlayerManagementService } from './player-management.service';
import { ItemGeneratorService } from './item-generator.service';
import { TutorialService } from './tutorial.service';
import { createTutorialServiceMock } from '../testing/tutorial-service.mock';
import { baseGold, bossPayout } from '../engine/rewards';
import { RelicManagerService } from './relic-manager.service';

describe('CombatManagerService - rewards', () => {
  let service: CombatManagerService;
  let players: PlayerManagementService;
  let items: ItemGeneratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: TutorialService, useValue: createTutorialServiceMock() }]
    });
    service = TestBed.inject(CombatManagerService);
    players = TestBed.inject(PlayerManagementService);
    items = TestBed.inject(ItemGeneratorService);
    service.stopLoop();
  });

  afterEach(() => service.destroy());

  function winCurrentFight() {
    service._currentMonster.currentHp = 0;
    players.player.currentHp = players.player.maxHp;
    service.endCombat();
  }

  function beatBoss(level: number) {
    players.player.level = level;
    players.player.xp = 0;
    service.generateMonster();
    expect(service.currentBossLevel).toBe(level);
    winCurrentFight();
  }

  it('awards 1 research credit per win', () => {
    const before = players.researchCredits;
    service.generateMonster(5, 'Common');
    winCurrentFight();
    expect(players.researchCredits).toBe(before + 1);
  });

  it('pays base gold through addGold, scaled by level, rarity and tier', () => {
    const gold = spyOn(players, 'addGold').and.callThrough();
    service.generateMonster(20, 'Rare');
    const m = service._currentMonster;
    const expected = baseGold(m.level, m.rarity, service.currentEncounter?.lootMultiplier ?? 1);
    winCurrentFight();
    expect(gold).toHaveBeenCalledWith(expected);
  });

  it('pays the full boss reward on the first clear and 25% on a repeat', () => {
    const gold = spyOn(players, 'addGold').and.callThrough();

    let tokens = players.setTokens;
    let skill = players.player.skillPoints;
    beatBoss(50);
    const first = bossPayout(50, true);
    expect(service.lastBossClear?.firstClear).toBeTrue();
    expect(players.setTokens - tokens).toBe(first.setTokens);
    expect(players.player.skillPoints - skill).toBeGreaterThanOrEqual(first.skillPoints);
    expect(gold).toHaveBeenCalledWith(first.gold);

    service.resetRunState();
    tokens = players.setTokens;
    beatBoss(50);
    const repeat = bossPayout(50, false);
    expect(service.lastBossClear?.firstClear).toBeFalse();
    expect(players.setTokens - tokens).toBe(repeat.setTokens);
    expect(gold).toHaveBeenCalledWith(repeat.gold);
    expect(repeat.gold).toBeLessThan(first.gold);
  });

  it('pays relic materials on a boss clear: full first, reduced on repeat', () => {
    const relics = TestBed.inject(RelicManagerService);
    beatBoss(50);
    const first = bossPayout(50, true).relicMaterials;
    expect(first).toBeGreaterThan(0);
    expect(relics.relicMaterials).toBe(first);
    service.resetRunState();
    beatBoss(50);
    const repeat = bossPayout(50, false).relicMaterials;
    expect(repeat).toBeLessThanOrEqual(first);
    expect(relics.relicMaterials).toBe(first + repeat);
  });

  it('drops set pieces at the boss level, not the post-level-up level', () => {
    const setItem = spyOn(items, 'generateSetItem').and.callThrough();
    beatBoss(50);
    expect(setItem).toHaveBeenCalled();
    expect(setItem.calls.mostRecent().args[0]).toBe(50);
    expect(players.player.level).toBeGreaterThan(50);
  });

  it('pays no boss reward for a regular win', () => {
    players.player.level = 30;
    const tokens = players.setTokens;
    service.generateMonster();
    winCurrentFight();
    expect(players.setTokens).toBe(tokens);
    expect(service.lastBossClear).toBeNull();
  });
});
