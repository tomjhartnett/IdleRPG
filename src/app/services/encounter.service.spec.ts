import { EncounterService } from './encounter.service';
import { TIER_ORDER } from '../models/encounter.model';

describe('EncounterService', () => {
  let svc: EncounterService;
  const stats = { playerDps: 10, playerEhp: 100, baseMonsterHp: 50, baseMonsterDps: 2 };
  /** Deterministic stream, offset so each run differs. */
  const seq = (offset = 0) => {
    let i = offset;
    return () => ((i++ * 0.37) + 0.11) % 1;
  };

  beforeEach(() => { svc = new EncounterService(); });

  it('starts Balanced with no current encounter and no deaths', () => {
    expect(svc.policy).toBe('Balanced');
    expect(svc.current).toBeNull();
    expect(svc.deathStreak).toBe(0);
    expect(svc.isRecovering).toBeFalse();
  });

  it('setPolicy updates the getter and the observable', () => {
    const seen: string[] = [];
    svc.getPolicy().subscribe(p => seen.push(p));
    svc.setPolicy('Safe');
    expect(svc.policy).toBe('Safe');
    expect(seen[seen.length - 1]).toBe('Safe');
  });

  it('counts consecutive losses, flags recovery at 2, and a win resets', () => {
    svc.recordLoss();
    expect(svc.isRecovering).toBeFalse();
    svc.recordLoss();
    expect(svc.deathStreak).toBe(2);
    expect(svc.isRecovering).toBeTrue();
    svc.recordWin();
    expect(svc.deathStreak).toBe(0);
    expect(svc.isRecovering).toBeFalse();
  });

  it('planNext stores the plan as current and returns it', () => {
    const plan = svc.planNext(stats, seq());
    expect(plan).toBeTruthy();
    expect(svc.current).toBe(plan);
  });

  it('after 5 losses only Weak encounters are rolled', () => {
    for (let i = 0; i < 5; i++) svc.recordLoss();
    for (let k = 0; k < 20; k++) {
      expect(svc.planNext(stats, seq(k)).tier).toBe('Weak');
    }
  });

  it('after 2 losses never rolls above Strong', () => {
    svc.recordLoss();
    svc.recordLoss();
    const allowed = TIER_ORDER.slice(0, 3);
    for (let k = 0; k < 20; k++) {
      expect(allowed).toContain(svc.planNext(stats, seq(k)).tier);
    }
  });

  it('reset clears deaths and current encounter', () => {
    svc.recordLoss();
    svc.planNext(stats, seq());
    svc.reset();
    expect(svc.deathStreak).toBe(0);
    expect(svc.current).toBeNull();
  });

  it('save data round-trips policy and load resets runtime state', () => {
    svc.setPolicy('Aggressive');
    const data = svc.getSaveData();
    const other = new EncounterService();
    other.recordLoss();
    other.loadSaveData(data);
    expect(other.policy).toBe('Aggressive');
    expect(other.deathStreak).toBe(0);
    other.loadSaveData(undefined);
    expect(other.policy).toBe('Balanced');
  });
});
