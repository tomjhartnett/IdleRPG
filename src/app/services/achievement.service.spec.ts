import { TestBed } from '@angular/core/testing';
import { AchievementService } from './achievement.service';
import { GameEventsService } from './game-events.service';
import { PlayerManagementService } from './player-management.service';

describe('AchievementService', () => {
  let svc: AchievementService;
  let events: GameEventsService;
  let player: any;

  beforeEach(() => {
    player = {
      addSkillPoint: jasmine.createSpy('sp'),
      addGold: jasmine.createSpy('gold'),
      awardResearchCredits: jasmine.createSpy('credits'),
    };
    TestBed.configureTestingModule({ providers: [{ provide: PlayerManagementService, useValue: player }] });
    events = TestBed.inject(GameEventsService);
    svc = TestBed.inject(AchievementService);
  });

  const kill = (tier: any = 'Standard') => events.emit({ type: 'kill', monsterLevel: 1, rarity: 'Common', tier, affixes: [], zoneId: 'greenwood', isBoss: false });

  it('unlocks first kill once and pays once', () => {
    const toasts: string[] = [];
    svc.unlockedNow$.subscribe(a => toasts.push(a.id));
    kill(); kill();
    expect(toasts).toEqual(['kill_1']);
    expect(player.addGold).toHaveBeenCalledTimes(1);
  });

  it('unlocks kill 100 with skill point', () => {
    for (let i = 0; i < 100; i++) kill();
    expect(svc.unlocked['kill_100']).toBeTrue();
    expect(player.addSkillPoint).toHaveBeenCalledTimes(1);
    expect(svc.titles).toContain('Slayer');
  });

  it('tracks first boss clear, nemesis, reforge rank and ascension', () => {
    events.emit({ type: 'bossClear', level: 25, firstClear: true });
    kill('Nemesis');
    events.emit({ type: 'rebirth', reforgeRank: 5 });
    events.emit({ type: 'relicAscended', id: 'r1' });
    ['boss_1', 'nemesis_1', 'reforge_1', 'reforge_5', 'relic_1'].forEach(id => expect(svc.unlocked[id]).withContext(id).toBeTrue());
    expect(svc.unlocked['boss_2']).toBeUndefined();
  });

  it('ignores a non-first boss clear for first-clear achievements', () => {
    events.emit({ type: 'bossClear', level: 50, firstClear: false });
    expect(svc.unlocked['boss_2']).toBeUndefined();
  });

  it('serialize/restore round-trips and does not re-award', () => {
    kill();
    const data = JSON.parse(JSON.stringify(svc.serialize()));
    svc.reset();
    expect(svc.unlockedCount).toBe(0);
    svc.restore(data);
    expect(JSON.parse(JSON.stringify(svc.serialize()))).toEqual(data);
    kill();
    expect(player.addGold).toHaveBeenCalledTimes(1);
    svc.restore(undefined);
    expect(svc.unlockedCount).toBe(0);
  });

  describe('titles', () => {
    it('only lets the player select an unlocked title', () => {
      expect(svc.setTitle('Novice')).toBeFalse();
      kill();
      expect(svc.availableTitles()).toContain('Novice');
      expect(svc.setTitle('Novice')).toBeTrue();
      expect(svc.selectedTitle).toBe('Novice');
      expect(svc.setTitle(null)).toBeTrue();
      expect(svc.selectedTitle).toBeNull();
    });

    it('persists the selection and drops a title that is no longer unlocked', () => {
      kill();
      svc.setTitle('Novice');
      const saved = JSON.parse(JSON.stringify(svc.serialize()));
      svc.reset();
      expect(svc.selectedTitle).toBeNull();
      svc.restore(saved);
      expect(svc.selectedTitle).toBe('Novice');
      svc.restore({ ...saved, unlocked: {} });
      expect(svc.selectedTitle).toBeNull();
      svc.restore({ stats: {}, unlocked: {} });
      expect(svc.selectedTitle).toBeNull();
    });
  });
});
