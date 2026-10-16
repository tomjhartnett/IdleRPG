import { TestBed } from '@angular/core/testing';
import { CombatManagerService, MAX_BACKLOG_REAL_SECONDS, MAX_CATCHUP_REAL_SECONDS } from './combat-manager.service';
import { PlayerManagementService } from './player-management.service';
import { ItemFilterService } from './item-filter.service';
import { ItemGeneratorService } from './item-generator.service';
import { GameEvent, GameEventsService } from './game-events.service';
import { TutorialService } from './tutorial.service';
import { createTutorialServiceMock } from '../testing/tutorial-service.mock';

describe('CombatManagerService - catch-up backlog, rebirth contract, auto-equip carry', () => {
  let service: CombatManagerService;
  let players: PlayerManagementService;
  let filter: ItemFilterService;
  let events: GameEvent[];
  let clock: number;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: TutorialService, useValue: createTutorialServiceMock() }]
    });
    service = TestBed.inject(CombatManagerService);
    players = TestBed.inject(PlayerManagementService);
    filter = TestBed.inject(ItemFilterService);
    filter._isFiltering = false;
    filter._isAutoEquiping = false;
    events = [];
    TestBed.inject(GameEventsService).events$.subscribe(e => events.push(e));
    service.stopLoop();
    clock = 1_000_000;
    spyOn(Date, 'now').and.callFake(() => clock);
    (service as any).lastTickAt = clock;
  });

  afterEach(() => service.destroy());

  function tickAfter(realSeconds: number) {
    clock += realSeconds * 1000;
    service.tick();
  }

  describe('catch-up backlog (CORE-4)', () => {
    beforeEach(() => {
      // A long recovery wait: time is consumed without fights or drops halting the loop.
      service.phase = 'recovering';
      (service as any).waitSeconds = 1e9;
    });

    it('simulates at most the per-tick cap and carries the rest into the next ticks', () => {
      service.speed = 1;
      tickAfter(MAX_CATCHUP_REAL_SECONDS + 70);
      expect(service.catchUpBacklogSeconds).toBeCloseTo(70, 6);
      tickAfter(0);
      expect(service.catchUpBacklogSeconds).toBeCloseTo(10, 6);
      tickAfter(0);
      expect(service.catchUpBacklogSeconds).toBe(0);
    });

    it('scales the budget and backlog with the game speed', () => {
      service.speed = 5;
      tickAfter(MAX_CATCHUP_REAL_SECONDS + 10);
      expect(service.catchUpBacklogSeconds).toBeCloseTo(50, 6);
    });

    it('caps the total backlog so a very long gap cannot run forever', () => {
      service.speed = 1;
      tickAfter(100_000);
      expect(service.catchUpBacklogSeconds).toBe(MAX_BACKLOG_REAL_SECONDS);
    });

    it('does not bank time that passed while halted', () => {
      service.speed = 1;
      service.isPaused = true;
      tickAfter(MAX_CATCHUP_REAL_SECONDS + 200);
      expect(service.catchUpBacklogSeconds).toBe(0);
    });

    it('clears the backlog when the loop is restarted', () => {
      service.speed = 1;
      tickAfter(MAX_CATCHUP_REAL_SECONDS + 70);
      expect(service.catchUpBacklogSeconds).toBeGreaterThan(0);
      service.startLoop();
      service.stopLoop();
      expect(service.catchUpBacklogSeconds).toBe(0);
    });
  });

  describe('performRebirth (CORE-8)', () => {
    it('resets the fight itself and starts the next run against the new Player', () => {
      service.generateMonster(5, 'Common');
      const oldEngine = service.engine;
      const oldPlayer = players.player;
      expect(oldEngine).not.toBeNull();

      service.performRebirth();

      expect(players.player).not.toBe(oldPlayer);
      expect(service.engine).not.toBeNull();
      expect(service.engine).not.toBe(oldEngine);
      expect(service.phase).toBe('fighting');
      expect(service.combatEnded).toBeFalse();
    });
  });

  describe('auto-equip reinforcement carry (CORE-5, Q-23 a)', () => {
    it('carries the replaced piece\'s +N to the new item', () => {
      const gen = TestBed.inject(ItemGeneratorService);
      const old = gen.generateItem(3, 'Common', 'Head');
      old.reinforceLevel = 4;
      players.player.inventorySet.addItem(old);
      const better = gen.generateItem(60, 'Mythic', 'Head');
      better.reinforceLevel = 0;
      spyOn(gen, 'generateItem').and.returnValue(better);
      filter._isFiltering = true;
      filter._isAutoEquiping = true;
      filter._autoUpgradeSetItems = false;

      service.generateMonster(5, 'Common');
      Object.defineProperty(service._currentMonster, 'xpAwarded', { value: 100, configurable: true });
      service._currentMonster.currentHp = 0;
      players.player.currentHp = players.player.maxHp;
      service.endCombat();

      expect(players.player.inventorySet.slots.get('Head')).toBe(better);
      expect(better.reinforceLevel).toBe(4);
      const loot = events.filter(e => e.type === 'loot').pop() as Extract<GameEvent, { type: 'loot' }>;
      expect(loot.outcome).toBe('equipped');
    });
  });
});
