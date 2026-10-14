import { FightEngine, FightCombatant, FightSetup, FightEvent } from './fight-engine';
import { rollAttack, withSeededRandom, AttackProfile } from '../utils/combat-math';
import { AffixId } from '../models/monster-affix.model';

/** A combatant with no armour or dodge, so damage is exact. */
class Dummy implements FightCombatant {
  currentHp: number;
  constructor(public maxHp: number, public critChance = 0, hp?: number) {
    this.currentHp = hp ?? maxHp;
  }
  takeDamage(dmg: number): number {
    const dealt = Math.min(this.currentHp, dmg);
    this.currentHp = Math.max(0, this.currentHp - dmg);
    return dmg >= 0 ? dealt : 0;
  }
}

const hit = (dmg: number, spd = 1): AttackProfile => ({ minDmg: dmg, maxDmg: dmg, attSpd: spd });

function setup(over: Partial<FightSetup> = {}): FightSetup {
  return {
    player: new Dummy(1000),
    monster: new Dummy(1000),
    playerAttacks: [hit(10)],
    monsterAttacks: [hit(10)],
    affixes: [],
    ...over
  };
}

const attacks = (events: FightEvent[], source: 'player' | 'monster') =>
  events.filter(e => e.type === 'attack' && e.source === source) as Extract<FightEvent, { type: 'attack' }>[];

describe('FightEngine', () => {
  it('is deterministic under a seed', () => {
    const run = () => withSeededRandom(42, () => {
      const engine = new FightEngine(setup({
        playerAttacks: [{ minDmg: 5, maxDmg: 40, attSpd: 1.3 }],
        monsterAttacks: [{ minDmg: 5, maxDmg: 35, attSpd: 1.1 }],
        player: new Dummy(500, 20), monster: new Dummy(500, 10),
        affixes: ['nimble', 'vampiric']
      }));
      const events = engine.runToEnd();
      return JSON.stringify({ events, outcome: engine.outcome, elapsed: engine.elapsed });
    });
    expect(run()).toBe(run());
  });

  it('advances by game time and stops at the deciding blow', () => {
    const engine = new FightEngine(setup({ monster: new Dummy(25), monsterAttacks: [hit(1, 100)] }));
    expect(attacks(engine.step(0.5), 'player').length).toBe(0);
    expect(engine.elapsed).toBeCloseTo(0.5);
    engine.step(10);
    expect(engine.outcome).toBe('win');
    expect(engine.elapsed).toBeCloseTo(3); // swings at 1, 2, 3
  });

  it('rolls inclusive of min and max', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 400; i++) seen.add(rollAttack({ minDmg: 1, maxDmg: 3, attSpd: 1 }, 0).damage);
    expect([...seen].sort()).toEqual([1, 2, 3]);
    expect(rollAttack({ minDmg: 7, maxDmg: 7, attSpd: 1 }, 0).damage).toBe(7);
  });

  it('a killing blow wins even if Thorns would kill the player', () => {
    const player = new Dummy(100, 0, 1);
    const engine = new FightEngine(setup({ player, monster: new Dummy(1000, 0, 5), affixes: ['thorned'] }));
    engine.runToEnd();
    expect(engine.outcome).toBe('win');
  });

  it('Thorned retaliates on hits that do not kill', () => {
    const engine = new FightEngine(setup({ affixes: ['thorned'], monsterAttacks: [hit(0, 100)] }));
    const events = engine.step(1);
    expect(events.some(e => e.type === 'thorns' && e.damage === 10)).toBeTrue(); // 1% of 1000 at speed 1
  });

  it('Armored reduces player damage by 35%', () => {
    const engine = new FightEngine(setup({ affixes: ['armored'], playerAttacks: [hit(100)], monsterAttacks: [hit(0, 100)] }));
    expect(attacks(engine.step(1), 'player')[0].damage).toBe(65);
  });

  it('Nimble dodges some attacks', () => {
    withSeededRandom(3, () => {
      const engine = new FightEngine(setup({ affixes: ['nimble'], monster: new Dummy(1e9), monsterAttacks: [hit(0, 1000)] }));
      const hits = attacks(engine.step(200), 'player');
      const dodged = hits.filter(h => h.dodged).length;
      expect(dodged).toBeGreaterThan(30);
      expect(dodged).toBeLessThan(90);
    });
  });

  it('Brutal hits 2.2x harder and 1.8x slower', () => {
    const engine = new FightEngine(setup({ affixes: ['brutal'], playerAttacks: [hit(0, 1000)] }));
    const hits = attacks(engine.step(4), 'monster');
    expect(hits.length).toBe(2); // at 1.8 and 3.6
    expect(hits[0].damage).toBe(22);
  });

  it('Frenzied attacks faster as the fight drags on', () => {
    const engine = new FightEngine(setup({ affixes: ['frenzied'], playerAttacks: [hit(0, 1000)], player: new Dummy(1e9) }));
    const early = attacks(engine.step(10), 'monster').length;
    engine.step(30);
    const late = attacks(engine.step(10), 'monster').length;
    expect(late).toBeGreaterThan(early);
  });

  it('Vampiric heals the monster for part of what it deals', () => {
    const engine = new FightEngine(setup({ affixes: ['vampiric'], monster: new Dummy(1000, 0, 500), playerAttacks: [hit(0, 1000)] }));
    const events = engine.step(1);
    expect(events.some(e => e.type === 'heal' && e.amount === 4)).toBeTrue();
  });

  it('Executioner hits harder when the player is wounded', () => {
    const full = new FightEngine(setup({ affixes: ['executioner'], playerAttacks: [hit(0, 1000)] }));
    const hurt = new FightEngine(setup({ affixes: ['executioner'], playerAttacks: [hit(0, 1000)], player: new Dummy(1000, 0, 100) }));
    expect(attacks(hurt.step(1), 'monster')[0].damage).toBeGreaterThan(attacks(full.step(1), 'monster')[0].damage);
  });

  it('Resistant halves critical hits', () => {
    const engine = new FightEngine(setup({ affixes: ['resistant'], player: new Dummy(1000, 100), playerAttacks: [hit(10)], monsterAttacks: [hit(0, 100)] }));
    expect(attacks(engine.step(1), 'player')[0].damage).toBe(10); // 10 x2 crit x0.5
  });

  it('Regenerating heals 3% of max HP per second', () => {
    const engine = new FightEngine(setup({ affixes: ['regenerating'], monster: new Dummy(1000, 0, 500), playerAttacks: [hit(0, 100)], monsterAttacks: [hit(0, 100)] }));
    engine.step(2);
    expect(engine.monster.currentHp).toBeCloseTo(560);
  });

  it('Nullifying scales the relic crit-damage and speed inputs', () => {
    const plain = new FightEngine(setup({ relicCritDmgBonus: 1, relicSpeedReduction: 0.5 }));
    const nulled = new FightEngine(setup({ relicCritDmgBonus: 1, relicSpeedReduction: 0.5, affixes: ['nullifying' as AffixId] }));
    expect(plain.critDmgBonus).toBe(1);
    expect(plain.playerIntervalScale).toBeCloseTo(0.5);
    expect(nulled.critDmgBonus).toBeCloseTo(0.4);
    expect(nulled.playerIntervalScale).toBeCloseTo(0.8);
  });

  it('a stalemate times out as a loss', () => {
    const engine = new FightEngine(setup({ playerAttacks: [hit(0)], monsterAttacks: [hit(0)] }));
    engine.runToEnd(30);
    expect(engine.outcome).toBe('loss');
    expect(engine.timedOut).toBeTrue();
  });

  it('accepts an abilities hook without casting anything yet', () => {
    const engine = new FightEngine(setup({ abilities: [{ id: 'fireball', manaCost: 10, cooldownSeconds: 5 }], mana: 50 }));
    engine.step(3);
    expect(engine.mana).toBe(50);
    expect(engine.abilityReadyAt['fireball']).toBe(0);
  });
});
