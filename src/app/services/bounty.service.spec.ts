import { TestBed } from '@angular/core/testing';
import { BountyService } from './bounty.service';
import { GameEvent, GameEventsService } from './game-events.service';
import { PlayerManagementService } from './player-management.service';
import { RelicManagerService } from './relic-manager.service';
import { applyEvent, generateBounty, nextBoss, nextTierGoal, readyTiers } from '../models/bounty.model';

describe('Bounties', () => {
  let svc: BountyService;
  let events: GameEventsService;
  let player: any;
  let relics: any;
  let date: Date;

  beforeEach(() => {
    player = {
      player: { level: 10 },
      addGold: jasmine.createSpy('addGold'),
      awardResearchCredits: jasmine.createSpy('credits'),
      awardSetTokens: jasmine.createSpy('tokens'),
    };
    relics = { addExp: jasmine.createSpy('addExp') };
    date = new Date(2026, 5, 1, 12, 0, 0);
    TestBed.configureTestingModule({
      providers: [
        { provide: PlayerManagementService, useValue: player },
        { provide: RelicManagerService, useValue: relics },
      ],
    });
    events = TestBed.inject(GameEventsService);
    svc = TestBed.inject(BountyService);
    svc.now = () => date;
    svc.reset();
  });

  const kill = (extra: any = {}) => events.emit({ type: 'kill', monsterLevel: 10, rarity: 'Common', tier: 'Standard', affixes: [], zoneId: 'greenwood', isBoss: false, ...extra });

  it('generates three distinct bounties plus a daily, scaled to level', () => {
    expect(svc.bounties.length).toBe(3);
    expect(new Set(svc.bounties.map(b => b.kind)).size).toBe(3);
    expect(svc.daily?.daily).toBeTrue();
    const low = generateBounty({ level: 1, kind: 'kills' });
    const high = generateBounty({ level: 100, kind: 'kills' });
    expect(high.target).toBeGreaterThan(low.target);
    expect(high.reward.gold).toBeGreaterThan(low.reward.gold);
  });

  it('progresses from events by kind', () => {
    const k = generateBounty({ level: 10, kind: 'kills' });
    const z = generateBounty({ level: 10, kind: 'zoneKills', zoneId: 'greenwood' });
    const s = generateBounty({ level: 10, kind: 'strongWins' });
    const a = generateBounty({ level: 10, kind: 'affixKills' });
    const e: Extract<GameEvent, {type: 'kill'}> = { type: 'kill', monsterLevel: 1, rarity: 'x', tier: 'Standard', affixes: [a.param!], zoneId: 'mirefen', isBoss: false };
    [k, z, s, a].forEach(b => applyEvent(b, e));
    expect([k.progress, z.progress, s.progress, a.progress]).toEqual([1, 0, 0, 1]);
    applyEvent(s, { ...e, tier: 'Elite' });
    expect(s.progress).toBe(1);
    const r = generateBounty({ level: 10, kind: 'reachLevel' });
    applyEvent(r, { type: 'levelUp', level: 12 });
    expect(r.progress).toBe(12);
    const f = generateBounty({ level: 10, kind: 'reinforce' });
    applyEvent(f, { type: 'reinforce', newLevel: 2 });
    applyEvent(f, { type: 'reinforce', newLevel: 1 });
    expect(f.progress).toBe(2);
    const bc = generateBounty({ level: 10, kind: 'bossClear' });
    applyEvent(bc, { type: 'bossClear', level: 25, firstClear: false });
    expect(bc.progress).toBe(1);
  });

  it('claim pays exactly once; the bounty stays and keeps counting', () => {
    svc.bounties[0] = generateBounty({ level: 10, kind: 'bossClear', id: 'x1' });
    events.emit({ type: 'bossClear', level: 25, firstClear: true });
    expect(svc.claimableCount).toBe(1);
    expect(svc.claim('x1')).toBeTrue();
    expect(svc.claim('x1')).toBeFalse();
    expect(player.addGold).toHaveBeenCalledTimes(1);
    expect(relics.addExp).toHaveBeenCalledTimes(1);
    expect(svc.bounties.find(b => b.id === 'x1')!.progress).toBe(0);
    expect(svc.claimableCount).toBe(0);
  });

  it('over-finishing: target 10, progress 27 pays 2x and leaves 7', () => {
    const b = generateBounty({ level: 10, kind: 'kills', id: 'k1' });
    b.target = 10; b.progress = 27; svc.bounties[0] = b;
    const gold = b.reward.gold, exp = b.reward.relicExp;
    expect(svc.claimableCount).toBe(1);
    expect(svc.claim('k1')).toBeTrue();
    expect(player.addGold).toHaveBeenCalledOnceWith(gold * 2);
    expect(relics.addExp).toHaveBeenCalledOnceWith(exp * 2);
    expect(b.progress).toBe(7);
    expect(svc.claim('k1')).toBeFalse();
    expect(player.addGold).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 3; i++) kill();
    expect(readyTiers(b)).toBe(1);
  });

  it('level bounty tiers: X=30 step 5 at level 41 is 3 tiers, claimed once', () => {
    const b = generateBounty({ level: 27, kind: 'reachLevel', id: 'l1' });
    b.target = 30; b.step = 5; b.progress = 27; svc.bounties[0] = b;
    expect(readyTiers(b)).toBe(0);
    events.emit({ type: 'levelUp', level: 41 });
    expect(readyTiers(b)).toBe(3);
    const gold = b.reward.gold;
    expect(svc.claim('l1')).toBeTrue();
    expect(player.addGold).toHaveBeenCalledOnceWith(gold * 3);
    expect(svc.claim('l1')).toBeFalse();
    expect(nextTierGoal(b)).toBe(45);
    events.emit({ type: 'levelUp', level: 45 });
    expect(readyTiers(b)).toBe(1);
  });

  it('daily stacks too', () => {
    const d = svc.daily!;
    d.kind = 'kills'; d.target = 5; d.progress = 12; delete d.step;
    const gold = d.reward.gold;
    expect(svc.claim(d.id)).toBeTrue();
    expect(player.addGold).toHaveBeenCalledOnceWith(gold * 2);
    expect(d.progress).toBe(2);
  });

  it('restores old-format data: completed unclaimed is 1 tier, claimed restarts', () => {
    const old = (o: any) => ({ ...generateBounty({ level: 10, kind: 'kills' }), ...o });
    const a = old({ id: 'a', target: 10, progress: 10 }); delete (a as any).step;
    const c = old({ id: 'c', target: 10, progress: 10, claimed: true });
    const lv = old({ id: 'lv', kind: 'reachLevel', target: 30, progress: 30 }); delete (lv as any).step; delete (lv as any).tiersClaimed;
    svc.restore({ bounties: [a, c, lv], daily: null, dailyDate: '' });
    const get = (id: string) => svc.bounties.find(b => b.id === id)!;
    expect(readyTiers(get('a'))).toBe(1);
    expect(readyTiers(get('c'))).toBe(0);
    expect(get('c').claimed).toBeFalse();
    expect(readyTiers(get('lv'))).toBe(1);
    expect(get('lv').step).toBe(5);
  });

  it('cannot claim an incomplete bounty', () => {
    expect(svc.claim(svc.bounties[0].id)).toBeFalse();
    expect(player.addGold).not.toHaveBeenCalled();
  });

  it('daily refreshes when the local date changes', () => {
    const first = svc.daily!.id;
    svc.fill();
    expect(svc.daily!.id).toBe(first);
    date = new Date(2026, 5, 2, 0, 5, 0);
    svc.fill();
    expect(svc.daily!.id).not.toBe(first);
    expect(svc.msUntilRefresh()).toBeGreaterThan(0);
  });

  it('allows one reroll per bounty per day', () => {
    const id = svc.bounties[0].id;
    expect(svc.reroll(id)).toBeTrue();
    const newId = svc.bounties[0].id;
    expect(newId).not.toBe(id);
    expect(svc.canReroll(newId)).toBeFalse();
    date = new Date(2026, 5, 2, 9, 0, 0);
    expect(svc.canReroll(newId)).toBeTrue();
  });

  it('serialize/restore round-trips', () => {
    kill();
    const data = JSON.parse(JSON.stringify(svc.serialize()));
    svc.reset();
    svc.restore(data);
    expect(JSON.parse(JSON.stringify(svc.serialize()))).toEqual(data);
    svc.restore(undefined);
    expect(svc.bounties.length).toBe(3);
  });

  it('nextBoss counts to the next multiple of 25', () => {
    expect(nextBoss(20)).toEqual(jasmine.objectContaining({ level: 25, levelsAway: 5 }));
    expect(nextBoss(25).levelsAway).toBe(25);
  });
});
