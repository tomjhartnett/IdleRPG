import { TestBed } from '@angular/core/testing';

import { ItemFilterService, Stat } from './item-filter.service';
import { ItemGeneratorService } from './item-generator.service';
import { Weapon } from '../models/item.model';

describe('ItemFilterService', () => {
  let service: ItemFilterService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ItemFilterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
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
