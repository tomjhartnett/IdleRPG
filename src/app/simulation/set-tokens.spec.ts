import { runSimulation } from './sim-engine';
import { SimSample } from './sim-types';
import { bossPayout } from '../engine/rewards';
import { SET_ROLL_COST } from '../models/set-vault.model';
import { ITEM_SETS } from '../models/item-set.model';

/**
 * Set tokens and rolls to the first complete set (fu-111). Opt-in, skipped unless Karma gets
 * '--late-game' or '--balance-report' (same gate as late-game-250.spec.ts); seeds via --late-seeds.
 *
 * Model (the sim awards tokens but never rolls, and records no token timeline):
 *  1. Run the sim to SET_TARGET with sampling every SAMPLE_EVERY fights.
 *  2. Replay the samples: whenever the level passes a milestone boss level, pay bossPayout(level, firstClear)
 *     (first clear once per seed, repeat after a rebirth). Collector prestige bonus is not modelled.
 *     The replayed total is printed next to SimResult.setTokens as a check.
 *  3. Rolls: uniform random unowned piece of ITEM_SETS (same rule as chooseSetRoll while any piece is unowned),
 *     plus a "pity" variant (piece from the set with most pieces owned). Free set drops are not modelled.
 *  4. Fights to roll n = first sample fight where cumulative tokens >= n * cost. Past the sim's last fight, income is
 *     extrapolated linearly at the token rate of the second half of the run (marked "extrap").
 */

const SET_TARGET = 250;
const SAMPLE_EVERY = 5;
const MAX_FIGHTS = 600_000;
const COSTS = [SET_ROLL_COST, 8];
const ALL_SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const args: string[] = (window as any).__karma__?.config?.args ?? [];
const ENABLED = args.includes('--late-game') || args.includes('--balance-report');
const seedArg = args.find(x => x.startsWith('--late-seeds='));
const parsed = seedArg ? seedArg.slice('--late-seeds='.length).split(',').map(Number).filter(n => Number.isFinite(n)) : [];
const SEEDS = parsed.length ? parsed : ALL_SEEDS;

const line = (text: string): void => console.log(`[SETTOK] ${text}`);

function mulberry32(start: number): () => number {
  let a = start;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rolls needed until some set has all its slots owned. */
function rollsToFirstSet(seed: number, pity: boolean): number {
  const rng = mulberry32(seed * 7919 + (pity ? 1 : 0));
  const owned = new Set<string>();
  const count = (id: string): number => ITEM_SETS.find(s => s.id === id)!.slots.filter(sl => owned.has(`${id}|${sl}`)).length;
  let n = 0;
  for (;;) {
    n++;
    let pool = ITEM_SETS.flatMap(s => s.slots.map(slot => ({ id: s.id, slot })))
      .filter(p => !owned.has(`${p.id}|${p.slot}`));
    if (pity) {
      const best = Math.max(...pool.map(p => count(p.id)));
      pool = pool.filter(p => count(p.id) === best);
    }
    const p = pool[Math.floor(rng() * pool.length)];
    owned.add(`${p.id}|${p.slot}`);
    if (ITEM_SETS.some(s => s.slots.every(sl => owned.has(`${s.id}|${sl}`)))) return n;
  }
}

interface Timeline { fights: number[]; tokens: number[]; bosses: number; total: number; lastFight: number; }

function replay(samples: SimSample[]): Timeline {
  const cleared = new Set<number>();
  const t: Timeline = { fights: [], tokens: [], bosses: 0, total: 0, lastFight: 0 };
  let prev = 1;
  for (const s of samples) {
    if (s.level < prev) prev = s.level; // reforge: level reset
    for (let lvl = prev + 1; lvl <= s.level; lvl++) {
      if (lvl % 25 !== 0) continue;
      const first = !cleared.has(lvl);
      cleared.add(lvl);
      const pay = bossPayout(lvl, first).setTokens;
      t.bosses++;
      if (pay > 0) { t.total += pay; t.fights.push(s.fight); t.tokens.push(t.total); }
    }
    prev = Math.max(prev, s.level);
    t.lastFight = s.fight;
  }
  return t;
}

/** Fight at which cumulative tokens first reach `need`; extrap when beyond the run. */
function fightFor(t: Timeline, need: number): { fight: number; extrap: boolean } {
  for (let i = 0; i < t.tokens.length; i++) if (t.tokens[i] >= need) return { fight: t.fights[i], extrap: false };
  const half = Math.floor(t.lastFight / 2);
  let atHalf = 0;
  for (let i = 0; i < t.tokens.length; i++) if (t.fights[i] <= half) atHalf = t.tokens[i];
  const rate = (t.total - atHalf) / Math.max(1, t.lastFight - half);
  return { fight: rate > 0 ? Math.round(t.lastFight + (need - t.total) / rate) : -1, extrap: true };
}

(ENABLED ? describe : xdescribe)('Set tokens and rolls to the first complete set', () => {
  beforeAll(() => line(`target L${SET_TARGET}, seeds ${SEEDS.join(',')}, costs ${COSTS.join(',')}, ${ITEM_SETS.length} sets`));

  for (const seed of SEEDS) {
    it(`set tokens seed ${seed}`, () => {
      const r = runSimulation({ targetLevel: SET_TARGET, maxFights: MAX_FIGHTS, sampleEveryFights: SAMPLE_EVERY, seed });
      const t = replay(r.samples);
      const per1k = (t.total / Math.max(1, r.totalFights) * 1000).toFixed(1);
      let out = `seed ${String(seed).padEnd(3)} reached=${r.reachedTarget} peak=${r.highestLevel} fights=${r.totalFights} ` +
        `rebirths=${r.rebirths} tokens=${t.total} (sim ${r.setTokens}) bossClears=${t.bosses} tokens/1000f=${per1k}`;
      for (const cost of COSTS) {
        const first = fightFor(t, cost);
        out += ` | cost${cost}: firstRollFight=${first.fight}`;
        for (const pity of [false, true]) {
          const rolls = rollsToFirstSet(seed, pity);
          const f = fightFor(t, rolls * cost);
          out += ` ${pity ? 'pity' : 'rand'}Rolls=${rolls} setFight=${f.fight}${f.extrap ? '(extrap)' : ''}`;
        }
      }
      line(out);
      expect(r.highestLevel).toBeGreaterThan(0);
    }, 600_000);
  }
});
