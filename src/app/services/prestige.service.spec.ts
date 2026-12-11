import { TestBed } from '@angular/core/testing';

import { FeatureUnlockService } from './feature-unlock.service';
import { PARAGON_STATS, paragonCost, PrestigeService } from './prestige.service';

describe('PrestigeService optional feature gate', () => {
  it('outside Angular DI there is no gate: paragon counts as unlocked', () => {
    const s = new PrestigeService();
    expect(s.paragonUnlocked).toBeTrue();
    expect(s.paragonUnlockLevel).toBe(0);
  });

  it('a real error from FeatureUnlockService is not swallowed', () => {
    TestBed.configureTestingModule({ providers: [{ provide: FeatureUnlockService, useFactory: () => { throw new Error('boom'); } }] });
    expect(() => TestBed.runInInjectionContext(() => new PrestigeService())).toThrowError(/boom/);
  });
});

describe('PrestigeService', () => {
  let service: PrestigeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PrestigeService);
    TestBed.inject(FeatureUnlockService).unlockAll();
    service.resetAll();
  });

  describe('paragon unlock gate', () => {
    beforeEach(() => {
      TestBed.inject(FeatureUnlockService).resetUnlocks();
      TestBed.inject(FeatureUnlockService).checkAndUnlock(200); // Prestige on, Paragon still locked
    });

    it('locked: pool XP does not convert, then converts on the first check after unlock', () => {
      maxAllTiers();
      expect(service.paragonUnlocked).toBeFalse();
      service.addXp(600);
      expect(service.paragonLevel).toBe(0);
      expect(service.availableXP).toBe(600);
      TestBed.inject(FeatureUnlockService).checkAndUnlock(800);
      service.addXp(1);
      expect(service.paragonLevel).toBe(1);
      expect(service.availableXP).toBe(0);
    });

    it('existing Paragon progress is kept while locked', () => {
      maxAllTiers();
      service.loadSaveData({ ...service.getSaveData(), paragon: { level: 5, xp: 10, spent: { Strength: 2 } } } as any);
      expect(service.paragonLevel).toBe(5);
      expect(service.getParagonStat('Strength')).toBe(2);
      service.addXp(100000);
      expect(service.paragonLevel).toBe(5);
    });
  });

  describe('accrual and respec', () => {
    it('XP does not accrue before Prestige unlocks (Q-16)', () => {
      const fu = TestBed.inject(FeatureUnlockService);
      fu.resetUnlocks();
      service.addXp(100);
      expect(service.getTotalPrestigeXP()).toBe(0);
      fu.checkAndUnlock(200);
      service.addXp(100);
      expect(service.getTotalPrestigeXP()).toBe(100);
    });

    it('respec keeps Total XP Earned and takes the 25% from the pool (META-2)', () => {
      service.addXp(1000);
      const p = service.getPaths()[0];
      service.spendXpOnPath(p.id);
      const spent = p.xpSpent;
      service.resetPath(p.id);
      expect(service.getTotalPrestigeXP()).toBe(1000);
      expect(service.availableXP).toBe(1000 - (spent - Math.floor(spent * 0.75)));
    });
  });

  /** Buy every tier of every path (3,500 XP). */
  function maxAllTiers(): void {
    service.addXp(3500);
    for (const p of service.getPaths()) {
      for (let i = 0; i < 3; i++) service.spendXpOnPath(p.id);
    }
  }

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('paragon cost grows exponentially', () => {
    expect(paragonCost(0)).toBe(500);
    expect(paragonCost(1)).toBe(575);
    expect(paragonCost(10)).toBe(Math.round(500 * Math.pow(1.15, 10)));
    expect(paragonCost(50)).toBeGreaterThan(paragonCost(10) * 100);
  });

  it('gives no Paragon before every tier is bought', () => {
    service.addXp(3000);
    expect(service.paragonLevel).toBe(0);
    expect(service.availableXP).toBe(3000);
  });

  it('overflow XP creates several levels at once with exact remainder', () => {
    maxAllTiers();
    expect(service.availableXP).toBe(0);
    const xp = paragonCost(0) + paragonCost(1) + paragonCost(2) + 7;
    service.addXp(xp);
    expect(service.paragonLevel).toBe(3);
    expect(service.paragonXp).toBe(7);
    expect(service.paragonPoints).toBe(3);
  });

  it('XP left in the pool when the last tier is bought flows into Paragon', () => {
    service.addXp(3500 + 600);
    for (const p of service.getPaths()) for (let i = 0; i < 3; i++) service.spendXpOnPath(p.id);
    expect(service.paragonLevel).toBe(1);
    expect(service.paragonXp).toBe(100);
  });

  it('spent points apply to bonuses and totals', () => {
    maxAllTiers();
    service.addXp(paragonCost(0) + paragonCost(1) + paragonCost(2) + paragonCost(3) + paragonCost(4));
    expect(service.paragonPoints).toBe(5);
    const before = service.calculatePrestigeBonuses()['Strength']?.percent ?? 0;
    const gold = service.getTotals().gold;
    expect(service.spendParagonPoint('Strength')).toBeTrue();
    expect(service.spendParagonPoint('Strength')).toBeTrue();
    expect(service.spendParagonPoint('Gold')).toBeTrue();
    expect(service.spendParagonPoint('CritDmg')).toBeTrue();
    expect(service.spendParagonPoint('Xp')).toBeTrue();
    expect(service.spendParagonPoint('Spirit')).toBeFalse();
    expect(service.calculatePrestigeBonuses()['Strength']!.percent).toBeCloseTo(before + 0.01, 10);
    expect(service.getTotals().gold).toBeCloseTo(gold + 0.01, 10);
    expect(service.getTotals().critDmg).toBeCloseTo(0.01, 10);
    expect(service.getTotals().xp).toBeCloseTo(0.01, 10);
    expect(PARAGON_STATS.length).toBe(8);
  });

  it('respec returns points and forfeits partial XP', () => {
    maxAllTiers();
    service.addXp(paragonCost(0) + 40);
    service.spendParagonPoint('Agility');
    expect(service.respecParagon()).toBeTrue();
    expect(service.paragonPoints).toBe(1);
    expect(service.paragonXp).toBe(0);
    expect(service.calculatePrestigeBonuses()['Agility']?.percent ?? 0).toBe(0);
    expect(service.respecParagon()).toBeFalse();
  });

  it('round-trips through save data', () => {
    maxAllTiers();
    service.addXp(paragonCost(0) + paragonCost(1) + 9);
    service.spendParagonPoint('Intellect');
    const data = JSON.parse(JSON.stringify(service.getSaveData()));
    service.resetAll();
    expect(service.paragonLevel).toBe(0);
    service.loadSaveData(data);
    expect(service.paragonLevel).toBe(2);
    expect(service.paragonXp).toBe(9);
    expect(service.paragonPoints).toBe(1);
    expect(service.getParagonStat('Intellect')).toBe(1);
  });

  it('old saves without paragon default to level 0', () => {
    service.loadSaveData({ totalPrestigeXP: 250, paths: [] });
    expect(service.paragonLevel).toBe(0);
    expect(service.paragonXp).toBe(0);
    expect(service.paragonPoints).toBe(0);
    expect(service.getAvailableXP()).toBe(250);
  });

  it('round trip save -> load -> save gives identical data', () => {
    maxAllTiers();
    service.addXp(paragonCost(0) + 7);
    service.spendParagonPoint('Strength');
    const first = JSON.parse(JSON.stringify(service.getSaveData()));
    service.resetAll();
    service.loadSaveData(first);
    expect(JSON.parse(JSON.stringify(service.getSaveData()))).toEqual(first);
  });

  it('loads an old-format save (partial path entries, no paragon, no forfeited, extra fields) without error', () => {
    const id = service.getSaveData().paths[0].id;
    const old = { totalPrestigeXP: 400, paths: [{ id }, { id: 'removed-path', tierIndex: 3 }], legacyField: true } as any;
    expect(() => service.loadSaveData(old)).not.toThrow();
    const p = service.getSaveData().paths.find(x => x.id === id)!;
    expect(p.xpSpent).toBe(0);
    expect(p.xpToNext).toBe(100);
    expect(p.tierIndex).toBe(0);
    expect(p.selectedOptions).toEqual([]);
    expect(service.getSaveData().xpForfeited).toBe(0);
    expect(service.paragonLevel).toBe(0);
    expect(() => service.loadSaveData(null)).not.toThrow();
    expect(() => service.loadSaveData(undefined)).not.toThrow();
  });
});
