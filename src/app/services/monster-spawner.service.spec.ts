import { TestBed } from '@angular/core/testing';
import { MonsterSpawnerService } from './monster-spawner.service';
import { EncounterService } from './encounter.service';
import { TutorialService } from './tutorial.service';
import { createTutorialServiceMock } from '../testing/tutorial-service.mock';
import { RARE_SPAWN_NAMES, corruptionExtraAffixes, corruptionLootMultiplier, zoneForLevel } from '../engine/zones';

describe('MonsterSpawnerService', () => {
  let service: MonsterSpawnerService;
  let encounters: EncounterService;
  let plan: any;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: TutorialService, useValue: createTutorialServiceMock() }]
    });
    service = TestBed.inject(MonsterSpawnerService);
    encounters = TestBed.inject(EncounterService);
    plan = { tier: 'Standard', hpMultiplier: 1, damageMultiplier: 1, lootMultiplier: 1, affixes: [] };
    spyOn(encounters, 'planNext').and.callFake(() => plan);
    spyOn(service, 'generateOffset').and.returnValue(1);
  });

  /** First level inside a Corrupted cycle, moved well clear of the band edge. */
  function corruptedLevel(): number {
    let l = 1;
    while (zoneForLevel(l).cycle < 1) l++;
    return l + 5;
  }

  describe('gate boss', () => {
    it('is the same fight on every attempt under one seed', () => {
      const a = service.spawn({ level: 25, bossLevel: 25, rareSpawn: null });
      const b = service.spawn({ level: 25, bossLevel: 25, rareSpawn: null });
      expect(a.monster.rarity).toBe('Boss');
      expect(a.encounter).toBeNull();
      expect(b.monster.name).toBe(a.monster.name);
      expect(b.monster.maxHp).toBe(a.monster.maxHp);
      expect(b.weapon.name).toBe(a.weapon.name);
      expect(b.weapon.DPS).toBe(a.weapon.DPS);
      expect(encounters.planNext).not.toHaveBeenCalled();
    });

    it('differs between gates', () => {
      expect(service.bossSeed(25)).not.toBe(service.bossSeed(50));
      expect(service.bossSeed(25)).toBe(service.bossSeed(25));
    });
  });

  describe('rarity', () => {
    it('rolls a rarity when none is forced', () => {
      const roll = spyOn(service, 'getRarity').and.returnValue('Rare');
      const s = service.spawn({ level: 10, bossLevel: null, rareSpawn: null });
      expect(roll).toHaveBeenCalledTimes(1);
      expect(s.monster.rarity).toBe('Rare');
    });

    it('skips the rarity roll when one is forced', () => {
      const roll = spyOn(service, 'getRarity').and.returnValue('Rare');
      const s = service.spawn({ level: 10, rarity: 'Epic', bossLevel: null, rareSpawn: null });
      expect(roll).not.toHaveBeenCalled();
      expect(s.monster.rarity).toBe('Epic');
    });
  });

  describe('corruption', () => {
    it('adds guaranteed affixes and a loot multiplier step in a Corrupted zone', () => {
      const level = corruptedLevel();
      const tier = zoneForLevel(level).cycle;
      const s = service.spawn({ level, rarity: 'Common', bossLevel: null, rareSpawn: null });
      expect(tier).toBeGreaterThan(0);
      expect(s.monster.affixes.length).toBe(corruptionExtraAffixes(tier));
      expect(s.monster.affixes.length).toBeGreaterThan(0);
      expect(s.encounter!.affixes).toBe(s.monster.affixes);
      expect(s.encounter!.lootMultiplier).toBeCloseTo(corruptionLootMultiplier(tier), 10);
    });

    it('leaves a normal zone untouched', () => {
      const s = service.spawn({ level: 10, rarity: 'Common', bossLevel: null, rareSpawn: null });
      expect(s.monster.affixes).toEqual([]);
      expect(s.encounter!.lootMultiplier).toBe(1);
    });
  });

  describe('rare spawns', () => {
    function baseline() {
      return service.spawn({ level: 10, rarity: 'Common', bossLevel: null, rareSpawn: null }).monster;
    }

    it('goblin: renamed, tiny HP, weak hits, no affixes', () => {
      plan.affixes = ['x'];
      const base = baseline();
      const s = service.spawn({ level: 10, rarity: 'Common', bossLevel: null, rareSpawn: 'goblin' });
      expect(s.monster.name).toBe(RARE_SPAWN_NAMES['goblin']);
      expect(s.monster.maxHp).toBe(Math.max(1, Math.round(base.maxHp * 0.15)));
      expect(s.monster.currentHp).toBe(s.monster.maxHp);
      expect(s.monster.damageScale).toBeCloseTo(base.damageScale * 0.25, 10);
      expect(s.monster.affixes).toEqual([]);
      expect(s.encounter!.affixes).toEqual([]);
    });

    it('mimic: renamed, 1.6x HP, 1.3x damage, keeps affixes', () => {
      plan.affixes = ['x'];
      const base = baseline();
      const s = service.spawn({ level: 10, rarity: 'Common', bossLevel: null, rareSpawn: 'mimic' });
      expect(s.monster.name).toBe(RARE_SPAWN_NAMES['mimic']);
      expect(s.monster.maxHp).toBe(Math.round(base.maxHp * 1.6));
      expect(s.monster.currentHp).toBe(s.monster.maxHp);
      expect(s.monster.damageScale).toBeCloseTo(base.damageScale * 1.3, 10);
      expect(s.monster.affixes).toEqual(['x'] as any);
    });
  });
});
