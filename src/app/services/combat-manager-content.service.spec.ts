import { TestBed } from '@angular/core/testing';
import { CombatManagerService } from './combat-manager.service';
import { PlayerManagementService } from './player-management.service';
import { ItemFilterService } from './item-filter.service';
import { GameEvent, GameEventsService } from './game-events.service';
import { ItemGeneratorService } from './item-generator.service';
import { TutorialService } from './tutorial.service';
import { createTutorialServiceMock } from '../testing/tutorial-service.mock';
import { lootLevel } from '../engine/rewards';
import { GOBLIN_ESCAPE_SECONDS } from '../engine/zones';

describe('CombatManagerService - rare spawns and Corruption', () => {
  let service: CombatManagerService;
  let players: PlayerManagementService;
  let events: GameEvent[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: TutorialService, useValue: createTutorialServiceMock() }]
    });
    service = TestBed.inject(CombatManagerService);
    players = TestBed.inject(PlayerManagementService);
    events = [];
    TestBed.inject(GameEventsService).events$.subscribe(e => events.push(e));
    service.stopLoop();
  });

  afterEach(() => service.destroy());

  it('a goblin that is not killed escapes after 8 game seconds with no death and no gold', () => {
    players.player.level = 5;
    service.rareRandom = () => 0.01; // goblin
    service.generateMonster(5);
    expect(service.rareSpawn).toBe('goblin');
    expect(service._currentMonster.name).toBe('Treasure Goblin');
    // keep the goblin alive and the player harmless
    service._currentMonster.maxHpOverride = 1e12;
    service._currentMonster.currentHp = 1e12;
    service.engine!.player.currentHp = 1e12;
    const gold = players.gold;
    const deaths = () => events.filter(e => e.type === 'death').length;
    service.advance(GOBLIN_ESCAPE_SECONDS - 1);
    expect(service.goblinSecondsLeft).toBeGreaterThan(0);
    expect(service.phase).toBe('fighting');
    service.advance(1);
    expect(service.goblinEscaped).toBeTrue();
    expect(service.phase).toBe('won');
    expect(deaths()).toBe(0);
    expect(events.filter(e => e.type === 'kill').length).toBe(0);
    expect(players.gold).toBe(gold);
  });

  it('killing a goblin pays 10x gold and emits a normal kill event', () => {
    players.player.level = 5;
    service.rareRandom = () => 0.01;
    service.generateMonster(5);
    const gold = players.gold;
    service._currentMonster.currentHp = 0;
    players.player.currentHp = players.player.maxHp;
    service.endCombat();
    const kill = events.find(e => e.type === 'kill') as Extract<GameEvent, { type: 'kill' }>;
    expect(kill).toBeDefined();
    expect((players.gold) - gold).toBeGreaterThanOrEqual(10);
  });

  it('a mimic always drops Rare or better loot at +5 item levels', () => {
    const f = TestBed.inject(ItemFilterService); f._isFiltering = true; f._isAutoEquiping = true;
    players.player.level = 10;
    service.rareRandom = () => 0.001; // mimic
    const order = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'];
    const gen = TestBed.inject(ItemGeneratorService);
    const spy = spyOn(gen, 'generateItem').and.callThrough();
    for (let i = 0; i < 15; i++) {
      service.generateMonster(10);
      expect(service.rareSpawn).toBe('mimic');
      expect(service._currentMonster.name).toBe('Mimic');
      const expectedLevel = lootLevel(service._currentMonster.level, players.player.level, service.currentEncounter?.lootMultiplier ?? 1) + 5;
      service._currentMonster.currentHp = 0;
      players.player.currentHp = players.player.maxHp;
      service.endCombat();
      const item = service._rewardItem!;
      expect(order.indexOf(item.rarity)).toBeGreaterThanOrEqual(2);
      expect(spy.calls.mostRecent().args[0]).toBeGreaterThanOrEqual(expectedLevel);
    }
  });

  it('Corrupted levels add a guaranteed affix and raise the loot multiplier', () => {
    players.player.level = 200;
    service.rareSpawnsEnabled = false;
    service.generateMonster(200, 'Common');
    const plan = service.currentEncounter!;
    expect(plan.affixes.length).toBeGreaterThanOrEqual(1);
    expect(plan.lootMultiplier).toBeGreaterThan(0);
    expect(service._currentMonster.affixes).toEqual(plan.affixes);
  });
});

describe('CombatManagerService gate boss is fixed per run', () => {
  it('rolls the same boss (name, stats, weapon) on every attempt at a gate this run', () => {
    const { TestBed } = require('@angular/core/testing');
    const { CombatManagerService } = require('./combat-manager.service');
    const { PlayerManagementService } = require('./player-management.service');
    const { TutorialService } = require('./tutorial.service');
    const { createTutorialServiceMock } = require('../testing/tutorial-service.mock');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: TutorialService, useValue: createTutorialServiceMock() }] });
    const service = TestBed.inject(CombatManagerService);
    const players = TestBed.inject(PlayerManagementService);
    service.stopLoop();
    players.player.level = 25;
    const seen: string[] = [];
    for (let i = 0; i < 40 && seen.length < 3; i++) {
      service.generateMonster();
      if (service.currentBossLevel !== null) {
        seen.push(`${service._currentMonster.name}|${service._currentMonster.maxHp}|${service._currentMonsterWeapon.DPS}`);
      }
    }
    service.destroy();
    expect(seen.length).toBeGreaterThan(1);
    expect(new Set(seen).size).toBe(1);
  });
});
