import { TestBed } from '@angular/core/testing';
import { AbilitySpec, FightEngine, FightEvent } from './fight-engine';
import { abilitiesForClass, abilityRank, buildAbilitySpecs, CLASS_ABILITY_IDS, passiveBonuses, SKILLS_UNLOCK_LEVEL } from './abilities';
import { Player } from '../models/entity.model';
import { InventorySet } from '../models/inventory-set.model';
import { PlayerManagementService } from '../services/player-management.service';
import { FeatureUnlockService } from '../services/feature-unlock.service';
import { GameEvent, GameEventsService } from '../services/game-events.service';
import { withSeededRandom } from '../utils/combat-math';

/** A deterministic combatant: no armour, no dodge. */
function dummy(hp: number, critChance = 0) {
  return {
    currentHp: hp, maxHp: hp, critChance,
    takeDamage(d: number) { this.currentHp = Math.max(0, this.currentHp - d); return d; }
  };
}

function fight(abilities: AbilitySpec[], o: { playerHp?: number; monsterHp?: number; mana?: number; regen?: number; monsterHit?: number; playerHit?: number } = {}) {
  const player = dummy(o.playerHp ?? 1000);
  const monster = dummy(o.monsterHp ?? 100000);
  const engine = new FightEngine({
    player, monster,
    playerAttacks: [{ minDmg: o.playerHit ?? 1, maxDmg: o.playerHit ?? 1, attSpd: 1 }],
    monsterAttacks: [{ minDmg: o.monsterHit ?? 10, maxDmg: o.monsterHit ?? 10, attSpd: 1 }],
    abilities, mana: o.mana ?? 1000, maxMana: o.mana ?? 1000, manaRegenPerSecond: o.regen ?? 0
  });
  return { player, monster, engine };
}

const of = <T extends FightEvent['type']>(events: FightEvent[], type: T) =>
  events.filter(e => e.type === type) as Extract<FightEvent, { type: T }>[];

describe('Class abilities (D7)', () => {
  describe('data', () => {
    it('gives each class five skills, staggered 1/5/10/20/30, plus two universal ones', () => {
      for (const id of ['warrior', 'rogue', 'mage'] as const) {
        expect(CLASS_ABILITY_IDS[id].length).toBe(5);
        expect(abilitiesForClass(id).slice(0, 5).map(a => a.unlockLevel)).toEqual([1, 5, 10, 20, 30]);
        expect(abilitiesForClass(id).length).toBe(7);
      }
      expect(abilitiesForClass('warrior')[0].icon).toBe('assets/gen/abilities/abl_heroic_strike.webp');
    });

    it('ranks are 0 while locked, 1 free on unlock, capped at 10', () => {
      expect(abilityRank('shadowstep', 29, {})).toBe(0);
      expect(abilityRank('shadowstep', 30, {})).toBe(1);
      expect(abilityRank('backstab', 5, { backstab: 99 })).toBe(10);
    });

    it('builds only unlocked abilities, and ranks scale them', () => {
      const ctx = { classId: 'warrior' as const, level: 6, skillLevels: {}, maxHp: 100, maxMana: 100, physicalHit: 100, spellHit: 100 };
      const ids = buildAbilitySpecs(ctx).map(a => a.id);
      expect(ids).toContain('iron_defense');
      expect(ids).not.toContain('battle_shout');
      const dmg = (lv: number) => (buildAbilitySpecs({ ...ctx, skillLevels: { heroic_strike: lv } })[0].effects![0] as any).amount;
      expect(dmg(5)).toBeGreaterThan(dmg(1));
    });
  });

  describe('engine effects', () => {
    it('deals direct damage', () => {
      const { engine } = fight([{ id: 'hit', manaCost: 0, cooldownSeconds: 100, role: 'damage', effects: [{ kind: 'damage', amount: 50 }] }]);
      const events = engine.step(2);
      const cast = of(events, 'ability');
      expect(cast.length).toBe(1);
      expect(cast[0].damage).toBe(50);
      expect(cast[0].crit).toBeFalse();
    });

    it('Backstab-style abilities always crit', () => {
      const { engine } = fight([{ id: 'bs', manaCost: 0, cooldownSeconds: 100, role: 'damage', effects: [{ kind: 'damage', amount: 50, guaranteedCrit: true }] }]);
      const cast = of(engine.step(2), 'ability')[0];
      expect(cast.crit).toBeTrue();
      expect(cast.damage).toBe(100);
    });

    it('applies poison as damage over time with status events', () => {
      const { engine } = fight([{ id: 'poison', manaCost: 0, cooldownSeconds: 100, role: 'damage', effects: [{ kind: 'dot', perTick: 7, ticks: 3, interval: 1 }] }]);
      const events = engine.step(10);
      const ticks = of(events, 'ability').filter(e => e.tick);
      expect(ticks.map(t => t.damage)).toEqual([7, 7, 7]);
      expect(of(events, 'status').map(s => `${s.status}:${s.state}`)).toEqual(['poison:applied', 'poison:expired']);
    });

    it('a shield absorbs incoming damage, then expires', () => {
      const { player, engine } = fight([{ id: 'shield', manaCost: 0, cooldownSeconds: 100, role: 'buff', effects: [{ kind: 'shield', amount: 25, duration: 50 }] }]);
      const events = engine.step(4.5); // hit at 1 lands; cast at 1.5; hits at 2,3,4 are shielded
      expect(player.currentHp).toBe(1000 - 10 - (30 - 25));
      expect(of(events, 'status').some(s => s.status === 'shield' && s.state === 'expired')).toBeTrue();
    });

    it('a dodge buff makes hits miss', () => {
      const { player, engine } = fight([{ id: 'evade', manaCost: 0, cooldownSeconds: 100, role: 'buff', effects: [{ kind: 'dodge', chance: 1, duration: 3 }] }]);
      engine.step(1.2);
      const before = player.currentHp;
      engine.step(3); // t 1.2 -> 4.2: hits at 2,3,4 all inside the buff
      expect(player.currentHp).toBe(before);
    });

    it('haste speeds up the player and slow delays the monster', () => {
      const count = (spec: AbilitySpec, side: 'player' | 'monster') => {
        const { engine } = fight([spec]);
        return of(engine.step(10.5), 'attack').filter(a => a.source === side).length;
      };
      const none: AbilitySpec = { id: 'x', manaCost: 0, cooldownSeconds: 100 };
      expect(count({ id: 'h', manaCost: 0, cooldownSeconds: 100, role: 'buff', effects: [{ kind: 'haste', pct: 0.5, duration: 100 }] }, 'player'))
        .toBeGreaterThan(count(none, 'player'));
      expect(count({ id: 's', manaCost: 0, cooldownSeconds: 100, role: 'damage', effects: [{ kind: 'damage', amount: 1 }, { kind: 'slow', pct: 1, duration: 100 }] }, 'monster'))
        .toBeLessThan(count(none, 'monster'));
    });

    it('the AI heals when HP is low, before attacking', () => {
      const { player, engine } = fight([
        { id: 'nuke', manaCost: 10, cooldownSeconds: 1, role: 'damage', effects: [{ kind: 'damage', amount: 500 }] },
        { id: 'heal', manaCost: 10, cooldownSeconds: 100, role: 'heal', effects: [{ kind: 'heal', amount: 300 }] }
      ]);
      player.currentHp = 300;
      const cast = of(engine.step(1.6), 'ability');
      expect(cast[0].id).toBe('heal');
      expect(cast[0].heal).toBe(300);
    });

    it('restores mana when low, and mana never goes negative', () => {
      const { engine } = fight([
        { id: 'nuke', manaCost: 40, cooldownSeconds: 0, role: 'damage', effects: [{ kind: 'damage', amount: 5 }] },
        { id: 'surge', manaCost: 0, cooldownSeconds: 20, role: 'mana', effects: [{ kind: 'mana', amount: 50 }] }
      ], { mana: 100 });
      const ids: string[] = [];
      for (let i = 0; i < 40; i++) {
        ids.push(...of(engine.step(0.5), 'ability').map(e => e.id));
        expect(engine.mana).toBeGreaterThanOrEqual(0);
      }
      expect(ids).toContain('surge');
    });

    it('respects cooldowns and mana', () => {
      const { engine } = fight([{ id: 'hit', manaCost: 10, cooldownSeconds: 5, role: 'damage', effects: [{ kind: 'damage', amount: 1 }] }], { mana: 25 });
      const casts = of(engine.step(30), 'ability');
      expect(casts.length).toBe(2);
      expect(casts[1].time - casts[0].time).toBeGreaterThanOrEqual(5);
      expect(engine.mana).toBe(5);
    });

    it('Second Wind fires once below its threshold, for free', () => {
      const { player, engine } = fight([{ id: 'sw', manaCost: 0, cooldownSeconds: 9999, passive: true, hpThreshold: 0.35, role: 'heal', effects: [{ kind: 'heal', amount: 100 }] }], { mana: 0 });
      player.currentHp = 200;
      const casts = of(engine.step(20), 'ability');
      expect(casts.length).toBe(1);
      expect(casts[0].heal).toBe(100);
    });

    it('is deterministic under a seed', () => {
      const run = () => withSeededRandom(7, () => {
        const p = new Player(new InventorySet(), 20);
        p.classId = 'rogue';
        const specs = buildAbilitySpecs({ classId: 'rogue', level: 20, skillLevels: {}, maxHp: p.maxHp, maxMana: 500, physicalHit: 30, spellHit: 30 });
        const m = dummy(3000, 5);
        const e = new FightEngine({ player: p, monster: m, playerAttacks: [{ minDmg: 10, maxDmg: 30, attSpd: 1.2 }],
          monsterAttacks: [{ minDmg: 20, maxDmg: 40, attSpd: 1.5 }], abilities: specs, mana: 500, maxMana: 500, manaRegenPerSecond: 5 });
        return JSON.stringify(e.runToEnd());
      });
      expect(run()).toBe(run());
    });
  });

  describe('Warrior early wall (fu-292)', () => {
    const noRank = () => 0;

    it('gives the Warrior +10% physical damage below the Skills unlock level only', () => {
      expect(passiveBonuses('warrior', noRank, SKILLS_UNLOCK_LEVEL - 1).physicalDamagePercent).toBeCloseTo(0.10, 10);
      expect(passiveBonuses('warrior', noRank, 1).physicalDamagePercent).toBeCloseTo(0.10, 10);
      expect(passiveBonuses('warrior', noRank, SKILLS_UNLOCK_LEVEL).physicalDamagePercent).toBe(0);
      expect(passiveBonuses('warrior', noRank, 300).physicalDamagePercent).toBe(0);
    });

    it('leaves the Rogue and the Mage without a physical damage bonus', () => {
      expect(passiveBonuses('rogue', noRank, SKILLS_UNLOCK_LEVEL - 1).physicalDamagePercent).toBe(0);
      expect(passiveBonuses('mage', noRank, SKILLS_UNLOCK_LEVEL - 1).physicalDamagePercent).toBe(0);
    });

    // Review rev_6a0c79668a74-1: the engine copy of the Skills unlock level must not drift from the service.
    it('keeps SKILLS_UNLOCK_LEVEL equal to the Skills unlock level in FeatureUnlockService', () => {
      expect(SKILLS_UNLOCK_LEVEL).toBe(TestBed.inject(FeatureUnlockService).getUnlockLevel('skills'));
    });
  });

  describe('class identity on the player', () => {
    let pms: PlayerManagementService;
    let events: GameEvent[];
    beforeEach(() => {
      pms = TestBed.inject(PlayerManagementService);
      events = [];
      TestBed.inject(GameEventsService).events$.subscribe(e => events.push(e));
    });

    it('applies the class growth spread to base stats', () => {
      const p = new Player(new InventorySet(), 10);
      p.classId = 'warrior';
      const warriorStr = p.strength;
      p.classId = 'mage';
      expect(p.intellect).toBeGreaterThan(p.strength);
      expect(warriorStr).toBeGreaterThan(p.strength);
      p.classId = 'rogue';
      expect(p.agility).toBeGreaterThan(p.intellect);
    });

    it('selectClass, getClassState and restoreClassState round-trip; undefined means warrior', () => {
      pms.selectClass('mage');
      pms.player.level = 10;
      pms.player.skillPoints = 2;
      pms.spendSkillPoint('fireball');
      expect(pms.getClassState()).toEqual(jasmine.objectContaining({ classId: 'mage', skillLevels: { fireball: 2 } }));
      pms.restoreClassState(undefined);
      expect(pms.getClassState()).toEqual(jasmine.objectContaining({ classId: 'warrior', skillLevels: {} }));
      pms.restoreClassState({ classId: 'rogue', skillLevels: { backstab: 4, bogus: 3 } });
      expect(pms.getClassState()).toEqual(jasmine.objectContaining({ classId: 'rogue', skillLevels: { backstab: 4 } }));
    });

    it('rebirth keeps the class and skill levels, and emits a rebirth event', () => {
      pms.selectClass('rogue');
      pms.player.level = 40;
      pms.player.skillPoints = 3;
      pms.spendSkillPoint('backstab');
      pms.spendSkillPoint('backstab');
      pms.upgradeWeapon();
      expect(pms.player.classId).toBe('rogue');
      expect(pms.player.skillLevels['backstab']).toBe(3);
      expect(pms.player.skillPoints).toBe(0); // rank 1->2 costs 1, 2->3 costs 2
      expect(events.some(e => e.type === 'rebirth')).toBeTrue();
    });

    it('passes abilities and mana to the fight', () => {
      pms.selectClass('mage');
      pms.player.peakLevel = 50; // skills cast only after the Skills unlock
      pms.checkUnlocks();
      const setup = pms.fightAbilitySetup();
      expect(setup.abilities.map(a => a.id)).toEqual(['fireball', 'healing_touch']);
      expect(setup.maxMana).toBe(pms.player.maxMana);
      expect(setup.manaRegenPerSecond).toBeGreaterThan(0);
    });

    it('emits researchPurchased', () => {
      pms.researchCredits = 1e9;
      pms.purchaseResearchUpgrade('combatMastery');
      expect(events).toContain(jasmine.objectContaining({ type: 'researchPurchased', key: 'combatMastery', level: 1 }));
    });
  });
});
