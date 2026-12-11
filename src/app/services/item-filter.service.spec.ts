import { TestBed } from '@angular/core/testing';

import { ItemFilterService, Stat } from './item-filter.service';
import { ItemGeneratorService } from './item-generator.service';
import { GameSaveService } from './game-save.service';
import { Weapon } from '../models/item.model';

describe('ItemFilterService optional save lookup', () => {
  it('save service missing: keeps the current slot without throwing', () => {
    const svc = new ItemFilterService({ get: () => null } as any);
    expect(() => svc.setActiveSlot(null)).not.toThrow();
  });

  it('a real error from the save lookup is not swallowed', () => {
    const svc = new ItemFilterService({ get: () => { throw new Error('boom'); } } as any);
    // the save lookup is lazy (not in the constructor): reading the weights triggers it
    expect(() => svc._weights).toThrowError(/boom/);
  });
});

describe('ItemFilterService', () => {
  let service: ItemFilterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ItemFilterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('weights per save slot', () => {
    const w = (n: number) => JSON.stringify([{ stat: Stat.Strength, weight: n }]);
    const strength = (s: ItemFilterService) => s._weights.find(x => x.stat === Stat.Strength)!.weight;
    const clear = () => ['weights', 'idleRpg_weights_1', 'idleRpg_weights_2'].forEach(k => localStorage.removeItem(k));
    beforeEach(clear);
    afterEach(clear);

    it('copies the global weights into a slot with none, keeping the global key', () => {
      localStorage.setItem('weights', w(7));
      const svc = new ItemFilterService();
      svc.setActiveSlot(1);
      expect(strength(svc)).toBe(7);
      expect(localStorage.getItem('idleRpg_weights_1')).toBe(w(7));
      expect(localStorage.getItem('weights')).toBe(w(7));
    });

    it('ignores the global key when the slot has its own weights', () => {
      localStorage.setItem('weights', w(7));
      localStorage.setItem('idleRpg_weights_1', w(3));
      const svc = new ItemFilterService();
      svc.setActiveSlot(1);
      expect(strength(svc)).toBe(3);
    });

    it('does not leak weight changes from slot A to slot B', () => {
      const svc = new ItemFilterService();
      svc.setActiveSlot(1);
      svc.setWeights([{ stat: Stat.Strength, weight: 9 }]);
      svc.setActiveSlot(2);
      expect(strength(svc)).toBe(1);
      svc.setActiveSlot(1);
      expect(strength(svc)).toBe(9);
    });

    it('follows the active save slot of GameSaveService', () => {
      localStorage.setItem('idleRpg_weights_1', w(3));
      localStorage.setItem('idleRpg_weights_2', w(5));
      const save = TestBed.inject(GameSaveService);
      const svc = TestBed.inject(ItemFilterService);
      save.setActiveSlot(1);
      expect(strength(svc)).toBe(3);
      save.setActiveSlot(2);
      expect(strength(svc)).toBe(5);
      svc.setWeights([{ stat: Stat.Strength, weight: 8 }]);
      expect(localStorage.getItem('idleRpg_weights_2')).toContain('8');
      expect(localStorage.getItem('idleRpg_weights_1')).toBe(w(3));
      save.setActiveSlot(1);
      expect(strength(svc)).toBe(3);
      save.setActiveSlot(null);
    });

    it('drops the in-memory weights of a deleted slot so a new game there starts at defaults', () => {
      localStorage.setItem('idleRpg_weights_1', w(3));
      const save = TestBed.inject(GameSaveService);
      const svc = TestBed.inject(ItemFilterService);
      save.setActiveSlot(1);
      expect(strength(svc)).toBe(3);
      save.deleteSave(1);
      expect(strength(svc)).toBe(1);
      save.setActiveSlot(null);
    });
  });

  describe('hardening', () => {
    afterEach(() => localStorage.removeItem('weights'));

    it('boots when the stored weights are corrupt', () => {
      localStorage.setItem('weights', '{definitely not json');
      expect(() => new ItemFilterService()).not.toThrow();
      localStorage.setItem('weights', '{"a":1}');
      const svc = new ItemFilterService();
      expect(svc._weights.length).toBeGreaterThan(0);
    });

    it('scores a faster weapon (lower attackSpeed) higher', () => {
      const gen = TestBed.inject(ItemGeneratorService);
      const fast = gen.generateItem(10, 'Rare', 'Main Hand') as Weapon;
      const slow = gen.generateItem(10, 'Rare', 'Main Hand') as Weapon;
      (fast as any)._attackSpeed = 1;
      (slow as any)._attackSpeed = 3;
      const svc = new ItemFilterService();
      svc._weights = [{ stat: Stat.AttSpd, weight: 1 }];
      expect(svc.scoreItem(fast)).toBeGreaterThan(svc.scoreItem(slow));
    });

    it('upgradeSetItem scales stats by the level ratio and sets the new level', () => {
      const gen = TestBed.inject(ItemGeneratorService);
      const setItem = gen.generateItem(10, 'Epic', 'Main Hand');
      const better = gen.generateItem(20, 'Epic', 'Main Hand');
      setItem.setId = 'x';
      setItem.stats = [{ stat: 'Strength', amount: 10 }] as any;
      setItem.maxStats = [{ stat: 'Strength', amount: 20 }] as any;
      service.upgradeSetItem(setItem, better);
      expect(setItem.level).toBe(20);
      expect(setItem.stats[0].amount).toBe(20);
      expect(setItem.maxStats[0].amount).toBe(40);
    });
  });
});
