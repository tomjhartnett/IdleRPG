import { TestBed } from '@angular/core/testing';
import { BonusAggregatorService } from './bonus-aggregator.service';
import { Relic, awakenMultiplier } from './relic-manager.service';
import { MONSTER_AFFIX_BONUSES } from '../models/entity.model';

function relic(id: string, level: number, awakening?: number): Relic {
  return { id, level, awakening } as unknown as Relic;
}

describe('BonusAggregatorService', () => {
  let service: BonusAggregatorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(BonusAggregatorService);
  });

  describe('researchBonuses', () => {
    it('is empty with no research levels', () => {
      expect(service.researchBonuses({})).toEqual({});
    });

    it('scales Combat Mastery to Strength and Intellect at 5% per level', () => {
      const b = service.researchBonuses({ combatMastery: 3 });
      expect(b['Strength']!.percent).toBeCloseTo(0.15, 10);
      expect(b['Intellect']!.percent).toBeCloseTo(0.15, 10);
      expect(b['Strength']!.flat).toBe(0);
      expect(b['Armor']).toBeUndefined();
    });

    it('scales Defensive Training to Armor and Stamina at 5% per level', () => {
      const b = service.researchBonuses({ defensiveTraining: 2 });
      expect(b['Armor']!.percent).toBeCloseTo(0.10, 10);
      expect(b['Stamina']!.percent).toBeCloseTo(0.10, 10);
      expect(b['Strength']).toBeUndefined();
    });

    it('ignores research that pays through gold or XP', () => {
      expect(service.researchBonuses({ treasureHunter: 5, quickLearner: 5 })).toEqual({});
    });
  });

  describe('setBonuses', () => {
    function pieces(n: number): Map<string, any> {
      const slots = ['Head', 'Chest', 'Legs', 'Hands', 'Feet', 'Shoulders'];
      return new Map(slots.slice(0, n).map(s => [s, { slot: s, setId: 'berserker_rage' }]));
    }

    it('is empty with no set pieces', () => {
      expect(service.setBonuses(new Map()).bonuses).toEqual({});
    });

    it('maps lowercase set stats to capitalised channels, flat as is', () => {
      const r = service.setBonuses(pieces(2));
      expect(r.bonuses['Strength']).toEqual({ flat: 50, percent: 0 });
      expect(r.bonuses['strength']).toBeUndefined();
    });

    it('divides whole-number set percents by 100', () => {
      const r = service.setBonuses(pieces(4));
      expect(r.bonuses['Strength']!.flat).toBe(50);
      expect(r.bonuses['Strength']!.percent).toBeCloseTo(0.4, 10);
    });

    it('skips set stats that have no player channel', () => {
      const r = service.setBonuses(pieces(6));
      const channels = ['Strength', 'Agility', 'Intellect', 'Spirit', 'Stamina', 'Armor', 'Crit', 'Dodge'];
      expect(Object.keys(r.bonuses).every(k => channels.includes(k))).toBeTrue();
    });
  });

  describe('relicBonuses', () => {
    it('is empty for non-stat relics', () => {
      expect(service.relicBonuses([relic('r5', 10), relic('r8', 10), relic('r16', 10)])).toEqual({});
    });

    it('maps every stat relic id to its channel', () => {
      const b = service.relicBonuses([
        relic('r1', 10), relic('r2', 10), relic('r3', 10), relic('r4', 10), relic('r12', 10),
        relic('r13', 10), relic('r14', 10), relic('r15', 10), relic('r20', 10)
      ]);
      expect(b['Crit']!.percent).toBeCloseTo(0.01, 10);
      expect(b['Dodge']!.percent).toBeCloseTo(0.01, 10);
      expect(b['Armor']!.percent).toBeCloseTo(0.02, 10);          // r2 + r13
      expect(b['Strength']!.flat).toBeCloseTo(5, 10);             // r3
      expect(b['Strength']!.percent).toBeCloseTo(0.01, 10);       // r20
      expect(b['Stamina']!.percent).toBeCloseTo(0.05 + 0.01, 10); // r12 + r15
      expect(b['Spirit']!.flat).toBeCloseTo(5, 10);               // r14
    });

    it('scales by awakening', () => {
      const plain = service.relicBonuses([relic('r3', 10)]);
      const awake = service.relicBonuses([relic('r3', 10, 2)]);
      const mult = awakenMultiplier({ awakening: 2 });
      expect(mult).toBeGreaterThan(1);
      expect(awake['Strength']!.flat).toBeCloseTo(plain['Strength']!.flat * mult, 10);
    });

    it('accumulates into an existing block and returns it', () => {
      const block = { Strength: { flat: 1, percent: 0.5 } };
      const out = service.relicBonuses([relic('r3', 4), relic('r20', 100)], block);
      expect(out).toBe(block);
      expect(block.Strength.flat).toBeCloseTo(1 + 2, 10);
      expect(block.Strength.percent).toBeCloseTo(0.5 + 0.1, 10);
    });
  });

  describe('bestiary', () => {
    it('sums flat and percent per kill count for the matching stat only', () => {
      const bestiary = { 'the Brutal': 3, 'the Titan': 2, 'of the Nimble': 5 };
      const str = service.bestiaryBonusForStat(bestiary, 'Strength');
      expect(str.flat).toBe(MONSTER_AFFIX_BONUSES['the Brutal'].flat * 3 + MONSTER_AFFIX_BONUSES['the Titan'].flat * 2);
      expect(str.percent).toBeCloseTo(0.01 * 3 + 0.02 * 2, 10);
      expect(service.bestiaryBonusForStat(bestiary, 'Agility').flat).toBe(5);
    });

    it('ignores unknown affixes and yields zeros for untouched stats', () => {
      expect(service.bestiaryBonusForStat({ 'of Nothing': 9 }, 'Strength')).toEqual({ flat: 0, percent: 0 });
    });

    it('bestiaryBonuses covers all eight stats', () => {
      const all = service.bestiaryBonuses({ 'the Brutal': 1 });
      expect(Object.keys(all).sort()).toEqual(['Agility', 'Armor', 'Crit', 'Dodge', 'Intellect', 'Spirit', 'Stamina', 'Strength']);
      expect(all.Strength!.flat).toBe(1);
      expect(all.Armor).toEqual({ flat: 0, percent: 0 });
    });
  });
});
