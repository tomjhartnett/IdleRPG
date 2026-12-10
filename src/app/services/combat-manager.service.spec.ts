import { TestBed } from '@angular/core/testing';
import { CombatManagerService } from './combat-manager.service';
import { PlayerManagementService } from './player-management.service';
import { TutorialService } from './tutorial.service';
import { createTutorialServiceMock } from '../testing/tutorial-service.mock';
import { withSeededRandom } from '../utils/combat-math';
import { GameEventsService } from './game-events.service';
import { ItemFilterService } from './item-filter.service';

describe('CombatManagerService (fight loop)', () => {
  let service: CombatManagerService;
  let players: PlayerManagementService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: TutorialService, useValue: createTutorialServiceMock() }]
    });
    service = TestBed.inject(CombatManagerService);
    players = TestBed.inject(PlayerManagementService);
    service.stopLoop();
    // Keep gear fixed between fights: auto-equip (on by default) changes the XP multiplier.
    const filter = TestBed.inject(ItemFilterService);
    filter._isFiltering = false;
    filter._isAutoEquiping = false;
  });

  afterEach(() => service.destroy());

  it('keeps the legacy flags compiling: Auto is always on, slow mode maps to speed', () => {
    service.is_testing_mode = false;
    expect(service.is_testing_mode).toBeTrue();
    service.is_slow_test_mode = false;
    expect(service.speed as number).toBe(5);
    service.is_slow_test_mode = true;
    expect(service.speed).toBe(1);
  });

  it('clamps speed to 5 unless set from dev code', () => {
    service.speed = 1000 as any;
    expect(service.speed as number).toBe(5);
    service.setSpeed(2);
    expect(service.speed as number).toBe(2);
    service.setSpeed(1000, { dev: true });
    expect(service.speed).toBe(1000);
  });

  it('starts a fight from idle when advanced', () => {
    expect(service.phase).toBe('idle');
    service.advance(0.01);
    expect(service.phase).toBe('fighting');
    expect(service.engine).not.toBeNull();
  });

  it('emits a kill event with the zone id on a win', () => {
    const seen: any[] = [];
    TestBed.inject(GameEventsService).events$.subscribe(e => seen.push(e));
    service.generateMonster(1, 'Common');
    service._currentMonster.currentHp = 0;
    service.endCombat();
    const kill = seen.find(e => e.type === 'kill');
    expect(kill).toEqual(jasmine.objectContaining({ type: 'kill', monsterLevel: service._currentMonster.level, zoneId: 'greenwood', isBoss: false }));
  });

  it('emits a death event on a loss', () => {
    const seen: any[] = [];
    TestBed.inject(GameEventsService).events$.subscribe(e => seen.push(e));
    service.generateMonster(1, 'Common');
    players.player.currentHp = 0;
    service.endCombat();
    expect(seen.some(e => e.type === 'death')).toBeTrue();
  });

  it('settles a win exactly once', () => {
    service.generateMonster(1, 'Common');
    const kill = spyOn(players, 'registerMonsterKill').and.callThrough();
    service._currentMonster.currentHp = 0;
    service.endCombat();
    service.endCombat();
    service.advance(0.5);
    expect(kill).toHaveBeenCalledTimes(1);
    expect(service.totalKills).toBe(1);
  });

  it('wins a fight driven purely by game time', () => {
    withSeededRandom(5, () => {
      service.generateMonster(1, 'Common');
      service._currentMonster.currentHp = 1;
      const before = service.totalKills;
      service.advance(30);
      expect(service.totalKills).toBeGreaterThan(before);
    });
  });

  it('pays nothing on death, recovers, then starts the next fight', () => {
    service.generateMonster(1, 'Common');
    const goldSpy = spyOn(players, 'addGold').and.callThrough();
    const xp = players.player.xp;
    const credits = players.researchCredits;
    players.player.currentHp = 0;
    service.endCombat();

    expect(service.totalKills).toBe(0);
    expect(goldSpy).not.toHaveBeenCalled();
    expect(players.player.xp).toBe(xp);
    expect(players.researchCredits).toBe(credits);
    expect(service.phase).toBe('recovering');
    expect(service.recoveryRemaining).toBe(3);

    service.advance(2);
    expect(service.phase).toBe('recovering');
    service.advance(1.01);
    expect(service.phase).toBe('fighting');
    expect(players.player.currentHp).toBe(players.player.maxHp);
  });

  it('halts for a pending manual loot decision and resumes on the next monster', () => {
    service.generateMonster(1, 'Common');
    (service as any).itemFilterService.setFiltering(false);
    service._currentMonster.currentHp = 0;
    service.endCombat();
    expect(service.phase).toBe('awaitingLoot');
    service.advance(10);
    expect(service.phase).toBe('awaitingLoot');
    service._rewardItem = undefined;
    service.generateMonster();
    expect(service.phase).toBe('fighting');
  });

  it('does not run while paused or after destroy', () => {
    service.isPaused = true;
    service.advance(10);
    expect(service.phase).toBe('idle');
    service.isPaused = false;
    service.destroy();
    service.advance(10);
    expect(service.phase).toBe('idle');
  });

  it('emits unlock$ exactly once when a level-up crosses an unlock level', () => {
    const seen: string[] = [];
    players.unlock$.subscribe(k => seen.push(k));
    players.player.level = 9;
    players.player.xp = players.player.xpToNextLevel - 1;
    service.generateMonster(9, 'Common');
    service._currentMonster.currentHp = 0;
    service.endCombat();
    expect(players.player.level).toBeGreaterThanOrEqual(10);
    expect(seen).toEqual(['bestiary']);
  });

  describe('boss gate', () => {
    function reachLevel(level: number) {
      players.player.level = level;
      players.player.xp = 0;
    }

    it('fights the zone boss first, then every 4th fight', () => {
      reachLevel(25);
      const seen: (number | null)[] = [];
      for (let i = 0; i < 5; i++) {
        service.generateMonster();
        seen.push(service.currentBossLevel);
      }
      expect(seen).toEqual([25, null, null, null, 25]);
      service.generateMonster();
      expect(service._currentMonster.rarity).not.toBe('Boss');
    });

    it('caps XP until the boss is beaten, then lifts the gate', () => {
      reachLevel(25);
      service.generateMonster();          // boss attempt 1
      service.generateMonster();          // regular fight
      service._currentMonster.currentHp = 0;
      service._currentMonster.maxHpOverride = 1;
      for (let i = 0; i < 3; i++) {
        service._currentMonster.currentHp = 0;
        service.endCombat();
        service.generateMonster();
      }
      expect(players.player.level).toBe(25);
      expect(players.player.xp).toBe(players.player.xpToNextLevel - 1);

      // Fight index 4 is the boss.
      expect(service.currentBossLevel).toBe(25);
      expect(service._currentMonster.name).toBe('Gnarlfang the Gnoll Chieftain');
      service._currentMonster.currentHp = 0;
      service.endCombat();
      expect(service.bossesClearedThisRun).toEqual([25]);
      expect(service.bossFirstClears).toEqual([25]);
      expect(players.player.level).toBeGreaterThan(25);
      expect(service.isBossGated).toBeFalse();
    });

    it('resetRunState clears this run but not lifetime first clears', () => {
      service.bossesClearedThisRun = [25, 50];
      service.bossFirstClears = [25, 50];
      service.resetRunState();
      expect(service.bossesClearedThisRun).toEqual([]);
      expect(service.bossFirstClears).toEqual([25, 50]);
    });
  });
});
