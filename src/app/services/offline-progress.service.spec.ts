import { fixedClock } from '../testing/fixed-clock';
import { OfflineProgressService } from './offline-progress.service';
import { xpToNextLevelFor } from '../engine/rewards';

function make(over: { level?: number; xp?: number; speed?: number; cleared?: number[] } = {}) {
  const player: any = {
    level: over.level ?? 1, xp: over.xp ?? 0,
    addExp(n: number) {
      this.xp += n;
      while (this.xp >= xpToNextLevelFor(this.level)) { this.xp -= xpToNextLevelFor(this.level); this.level++; }
    }
  };
  const pms: any = { player, gold: 0, researchCredits: 0, awardResearchCredits(n: number) { this.researchCredits += n; } };
  const rested = { v: 0 };
  const combat: any = { get restedXp() { return rested.v; }, get restedCap() { return 1.5 * xpToNextLevelFor(player.level); }, rested$: null, setRested(v: number) { rested.v = Math.min(v, 1.5 * xpToNextLevelFor(player.level)); }, addRested(n: number) { const b = rested.v; this.setRested(b + n); return rested.v - b; }, totalKills: 0, speed: over.speed ?? 1, bossesClearedThisRun: over.cleared ?? [], isBossGated: false, currentBossLevel: null };
  const prestige: any = { addXp: jasmine.createSpy('pxp') };
  const relics: any = { addExp: jasmine.createSpy('rxp') };
  const svc = new OfflineProgressService(combat, pms, prestige, relics);
  return { svc, pms, combat, prestige, relics, player };
}

describe('OfflineProgressService', () => {
  beforeEach(() => fixedClock.install());
  afterEach(() => fixedClock.uninstall());

  it('awards nothing with no rate history', () => {
    const { svc, pms } = make();
    svc.restore({ rates: null, lastSeen: 1000 });
    expect(svc.claim(1000 + 3600_000)).toBeNull();
    expect(pms.gold).toBe(0);
  });

  it('awards rate x away x 50% and adds gold directly', () => {
    const { svc, pms, combat, prestige } = make();
    svc.restore({ rates: { kills: 1, gold: 10, xp: 2, credits: 0.5 }, lastSeen: 1 });
    const s = svc.claim(1 + 1000_000)!; // 1000 s away
    expect(s.fights).toBe(500);
    expect(s.gold).toBe(5000);
    expect(pms.gold).toBe(5000);
    expect(s.credits).toBe(250);
    expect(pms.researchCredits).toBe(250);
    expect(combat.totalKills).toBe(500);
    expect(prestige.addXp).toHaveBeenCalledWith(500);
    expect(s.xp).toBe(1000);
  });

  it('ignores absences of a minute or less', () => {
    const { svc } = make();
    svc.restore({ rates: { kills: 1, gold: 1, xp: 1, credits: 1 }, lastSeen: 5 });
    expect(svc.claim(5 + 60_000)).toBeNull();
  });

  it('caps away time at 8 hours', () => {
    const { svc } = make();
    svc.restore({ rates: { kills: 1, gold: 0, xp: 0, credits: 0 }, lastSeen: 5 });
    const s = svc.claim(5 + 100 * 3600_000)!;
    expect(s.awaySec).toBe(8 * 3600);
    expect(s.fights).toBe(8 * 3600 * 0.5);
  });

  it('stops XP at an uncleared boss gate', () => {
    const { svc, player, combat } = make({ level: 25, xp: 0 });
    combat.isBossGated = true;
    svc.restore({ rates: { kills: 1, gold: 0, xp: 1000, credits: 0 }, lastSeen: 5 });
    const s = svc.claim(5 + 3600_000)!;
    expect(player.level).toBe(25);
    expect(player.xp).toBe(xpToNextLevelFor(25) - 1);
    expect(s.gated).toBe(true);
    expect(s.bossName).toBe('Gnarlfang the Gnoll Chieftain');
  });

  it('normalises sampled rates by combat speed', () => {
    const { svc, combat } = make({ speed: 5 });
    svc.start();
    const t0 = (svc as any).last.t;
    combat.totalKills = 150; // 150 kills in 30 real s at 5x = 150 game s
    svc.sample(t0 + 30_000);
    svc.stop();
    expect(svc.rates!.kills).toBeCloseTo(1, 5);
  });

  it('smooths later samples with an EMA', () => {
    const { svc, combat } = make();
    svc.start();
    const t0 = (svc as any).last.t;
    combat.totalKills = 30; svc.sample(t0 + 30_000); // 1/s
    svc.sample(t0 + 60_000); // 0/s
    svc.stop();
    expect(svc.rates!.kills).toBeCloseTo(0.8, 5);
  });

  it('round-trips and rejects a corrupt snapshot', () => {
    const { svc } = make();
    svc.restore({ rates: { kills: 1, gold: 2, xp: 3, credits: 4 }, lastSeen: 9 });
    expect(svc.getSnapshot().rates).toEqual({ kills: 1, gold: 2, xp: 3, credits: 4 });
    svc.restore({ rates: { kills: NaN, gold: 2, xp: 3, credits: 4 }, lastSeen: 9 });
    expect(svc.rates).toBeNull();
  });
  it('accrues rested XP at 25% of a level per away hour and persists it', () => {
    const { svc, combat } = make({ level: 5 });
    svc.restore({ rates: { kills: 1, gold: 0, xp: 0, credits: 0 }, lastSeen: 1 });
    const s = svc.claim(1 + 2 * 3600_000)!;
    const need = xpToNextLevelFor(5);
    expect(s.restedGained).toBe(Math.floor(2 * need * 0.25));
    expect(combat.restedXp).toBeCloseTo(2 * need * 0.25, 5);
    expect(svc.getSnapshot().restedXp).toBeCloseTo(2 * need * 0.25, 5);
  });

  it('caps the rested pool at 1.5 levels', () => {
    const { svc, combat } = make({ level: 5 });
    svc.restore({ rates: { kills: 1, gold: 0, xp: 0, credits: 0 }, lastSeen: 1 });
    svc.claim(1 + 8 * 3600_000);
    expect(combat.restedXp).toBe(1.5 * xpToNextLevelFor(5));
  });

  it('restores a saved pool from the snapshot', () => {
    const { svc, combat } = make({ level: 5 });
    svc.restore({ rates: null, lastSeen: 1, restedXp: 7 });
    expect(combat.restedXp).toBe(7);
  });

  it('replays offline kills as kill events, capped', () => {
    const { svc } = make();
    const emitted: any[] = [];
    (svc as any).events = { emit: (e: any) => emitted.push(e) };
    svc.restore({ rates: { kills: 1, gold: 1, xp: 0, credits: 0 }, lastSeen: 1 });
    svc.claim(1 + 1000_000); // 500 fights
    expect(emitted.length).toBe(500);
    expect(emitted[0].type).toBe('kill');
    emitted.length = 0;
    svc.restore({ rates: { kills: 10, gold: 1, xp: 0, credits: 0 }, lastSeen: 1 });
    svc.claim(1 + 1000_000); // 5000 fights
    expect(emitted.length).toBe(OfflineProgressService.MAX_REPLAY_KILLS);
  });

  it('skips a sample when total XP fell (rebirth)', () => {
    const { svc, player } = make({ level: 5 });
    svc.start();
    svc.sample(Date.now() + 30_000);
    const before = svc.rates;
    player.level = 1;
    svc.sample(Date.now() + 60_000);
    expect(svc.rates).toEqual(before);
    svc.stop();
  });
});
