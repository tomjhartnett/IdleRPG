import { TestBed } from '@angular/core/testing';
import { BountyService } from './bounty.service';
import { GameEvent, GameEventsService } from './game-events.service';
import { PlayerManagementService } from './player-management.service';
import { RelicManagerService } from './relic-manager.service';
import { applyEvent, generateBounty, nextBoss } from '../models/bounty.model';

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

  it('claim pays exactly once and replaces the bounty', () => {
    svc.bounties[0] = generateBounty({ level: 10, kind: 'bossClear', id: 'x1' });
    events.emit({ type: 'bossClear', level: 25, firstClear: true });
    expect(svc.claimableCount).toBe(1);
    expect(svc.claim('x1')).toBeTrue();
    expect(svc.claim('x1')).toBeFalse();
    expect(player.addGold).toHaveBeenCalledTimes(1);
    expect(player.awardResearchCredits).toHaveBeenCalledTimes(1);
    expect(relics.addExp).toHaveBeenCalledTimes(1);
    expect(svc.bounties.length).toBe(3);
    expect(svc.bounties.find(b => b.id === 'x1')).toBeUndefined();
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
