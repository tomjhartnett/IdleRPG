import { Monster } from '../models/entity.model';
import { ITEM_SETS } from '../models/item-set.model';
import { isMilestoneBossLevel } from '../models/milestone-boss.model';
import { gatedXp, victoryXp, xpToNextLevelFor, WIN_PAUSE_SECONDS } from '../engine/rewards';
import { MAX_RESEARCH_LEVEL } from '../services/player-management.service';
import { CombatManagerService } from '../services/combat-manager.service';

/**
 * Prestige 200 floor (fu-301). A hard lower bound on how few fights, and how little fight
 * time, a perfect player needs to reach level 200 (the Prestige unlock, feature-unlock.service.ts:51).
 * Not a prediction: every rule that cannot be bounded exactly takes the most generous value.
 * See docs/balance/2026-12/prestige-200-floor.md.
 *
 * Read it with:
 *   BALANCE_REPORT=1 npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/simulation/prestige-floor.spec.ts 2>&1 | grep "\[FLOOR\]"
 */

const TARGET = 200;
const RESEARCH_UNLOCK_LEVEL = 100; // feature-unlock.service.ts:50
const RESEARCH_QUICK_LEARNER_MAX = MAX_RESEARCH_LEVEL * 0.10; // player-management.service.ts:829
/** Interval of one player swing, so a one-hit kill takes this long (fight-engine.ts:243 floors it at 0.01). */
const ENGINE_FLOOR_SECONDS = 0.01;
/** Slowest-weapon-free reading: the generator never rolls a weapon faster than 0.8 (item-generator.service.ts:212). */
const GENERATOR_FLOOR_SECONDS = 0.8;
/** Rarity roll odds (sim-engine.ts:370-377; private there, so copied). */
const RARITY_ODDS: [('Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary'), number][] = [
  ['Common', 0.60], ['Uncommon', 0.25], ['Rare', 0.10], ['Epic', 0.04], ['Legendary', 0.01]
];

interface Scenario {
  name: string;
  /** 'legendary': every non-boss kill is Legendary; 'expected': the rarity-weighted mean. */
  rarity: 'legendary' | 'expected';
  /** Rested pool refilled to its cap before every fight. */
  rested: boolean;
  /** Research (from L100) and set XP bonuses on. */
  bonuses: boolean;
}

interface FloorResult {
  fights: number;
  /** Fights taken when the level first reached 50, 100, 150, 200. */
  fightsAt: Record<number, number>;
  bossFights: number;
}

function setXpMultiplier(): number {
  let pct = 0;
  for (const set of ITEM_SETS) {
    for (const bonus of set.bonuses) {
      for (const m of bonus.modifiers) if (m.type === 'stat' && m.stat === 'xpPercent') pct += m.value;
    }
  }
  return pct / 100;
}

function killXp(level: number, rarity: Monster['rarity']): number {
  return new Monster(level, rarity).xpAwarded;
}

function meanKillXp(level: number): number {
  return RARITY_ODDS.reduce((s, [r, p]) => s + p * killXp(level, r), 0);
}

export function computeFloor(sc: Scenario): FloorResult {
  const setMult = sc.bonuses ? setXpMultiplier() : 0;
  let level = 1;
  let xp = 0;
  let fights = 0;
  let bossFights = 0;
  const fightsAt: Record<number, number> = {};
  const cleared: number[] = [];

  while (level < TARGET && fights < 1_000_000) {
    const isBoss = isMilestoneBossLevel(level) && !cleared.includes(level);
    // The first fight at a gate is the boss attempt (rewards.ts:90); a perfect player wins it.
    const monsterXp = isBoss
      ? killXp(level, 'Boss')
      : sc.rarity === 'legendary' ? killXp(level, 'Legendary') : meanKillXp(level);
    if (isBoss) { cleared.push(level); bossFights++; }

    const research = sc.bonuses && level >= RESEARCH_UNLOCK_LEVEL ? RESEARCH_QUICK_LEARNER_MAX : 0;
    // Weapon level 1: the monster/weapon gap multiplier sits at its catch-up cap (rewards.ts:28-32, 53).
    const baseRaw = victoryXp(monsterXp, level, 1, 0, 1 + research + setMult);
    const base = gatedXp(level, xp, baseRaw, cleared);
    let gain = base;
    if (sc.rested) {
      const pool = CombatManagerService.REST_CAP_LEVELS * xpToNextLevelFor(level);
      gain = gatedXp(level, xp, base + Math.min(base, pool), cleared);
    }
    fights++;

    xp += gain;
    while (xp >= xpToNextLevelFor(level)) {
      xp -= xpToNextLevelFor(level);
      level++;
      if ([50, 100, 150, 200].includes(level)) fightsAt[level] = fights;
    }
  }
  return { fights, fightsAt, bossFights };
}

const SCENARIOS: Scenario[] = [
  { name: 'S1 hard floor: Legendary every kill, rested full, bonuses', rarity: 'legendary', rested: true, bonuses: true },
  { name: 'S2 expected rarity, rested full, bonuses', rarity: 'expected', rested: true, bonuses: true },
  { name: 'S3 Legendary every kill, no rested, bonuses', rarity: 'legendary', rested: false, bonuses: true },
  { name: 'S4 bare engine: expected rarity, no rested, no bonuses', rarity: 'expected', rested: false, bonuses: false }
];

const ENABLED = ((window as any).__karma__?.config?.args ?? []).includes('--balance-report');

function line(text: string): void {
  console.log(`[FLOOR] ${text}`);
}

(ENABLED ? describe : xdescribe)('Prestige 200 floor report', () => {
  it('prints the floor per scenario and band', () => {
    line(`target L${TARGET}; set xp bonus sum ${(setXpMultiplier() * 100).toFixed(0)}%; research +${(RESEARCH_QUICK_LEARNER_MAX * 100).toFixed(0)}% from L${RESEARCH_UNLOCK_LEVEL}; win pause ${WIN_PAUSE_SECONDS}s`);
    for (const sc of SCENARIOS) {
      const r = computeFloor(sc);
      const bands = [50, 100, 150, 200].map((end, i) => {
        const start = i === 0 ? 0 : r.fightsAt[end - 50];
        return `L${i === 0 ? 1 : end - 50}-${end}: ${r.fightsAt[end] - start}`;
      }).join(' | ');
      const hrs = (s: number) => (s / 3600).toFixed(4);
      const t1 = r.fights * ENGINE_FLOOR_SECONDS;
      const t2 = r.fights * GENERATOR_FLOOR_SECONDS;
      const t3 = r.fights * (GENERATOR_FLOOR_SECONDS + WIN_PAUSE_SECONDS);
      line(`${sc.name}`);
      line(`  fights ${r.fights} (boss ${r.bossFights}) | bands ${bands}`);
      line(`  fight time: engine floor ${ENGINE_FLOOR_SECONDS}s/fight = ${t1.toFixed(1)}s (${hrs(t1)}h); ` +
        `${GENERATOR_FLOOR_SECONDS}s/fight = ${t2.toFixed(1)}s (${hrs(t2)}h); with ${WIN_PAUSE_SECONDS}s win pause = ${t3.toFixed(1)}s (${hrs(t3)}h)`);
      const perBandSeconds = [50, 100, 150, 200].map((end, i) => {
        const start = i === 0 ? 0 : r.fightsAt[end - 50];
        return `${((r.fightsAt[end] - start) * GENERATOR_FLOOR_SECONDS).toFixed(1)}s`;
      }).join(' | ');
      line(`  per band seconds at ${GENERATOR_FLOOR_SECONDS}s/fight: ${perBandSeconds}`);
    }
  });
});

describe('Prestige 200 floor sanity', () => {
  it('reaches level 200 in a positive number of fights, ordered by how generous the scenario is', () => {
    const [s1, s2, s3, s4] = SCENARIOS.map(computeFloor);
    expect(s1.fights).toBeGreaterThan(0);
    expect(s1.fightsAt[200]).toBe(s1.fights);
    expect(s1.fights).toBeLessThanOrEqual(s2.fights);
    expect(s1.fights).toBeLessThanOrEqual(s3.fights);
    expect(s2.fights).toBeLessThanOrEqual(s4.fights);
    expect(s3.fights).toBeLessThanOrEqual(s4.fights);
    expect(s4.fights).toBeLessThan(100_000);
  });

  it('banks fights per band in order and clears every milestone boss below 200', () => {
    const r = computeFloor(SCENARIOS[0]);
    expect(r.fightsAt[50]).toBeGreaterThan(0);
    expect(r.fightsAt[100]).toBeGreaterThan(r.fightsAt[50]);
    expect(r.fightsAt[150]).toBeGreaterThan(r.fightsAt[100]);
    expect(r.fightsAt[200]).toBeGreaterThan(r.fightsAt[150]);
    expect(r.bossFights).toBe(7); // 25, 50, ... 175
  });

  it('pins hand-worked engine values the floor is built on', () => {
    // rewards.ts:23-24: xpToNextLevelFor(L) = round(10 * L^1.4). L1: 10 * 1 = 10. L2: 10 * 2^1.4 = 26.39 -> 26.
    expect(xpToNextLevelFor(1)).toBe(10);
    expect(xpToNextLevelFor(2)).toBe(26);
    // entity.model.ts:380-390: xpAwarded = level * rarityScale * 5. L10 Legendary: 10 * 16 * 5 = 800. L7 Common: 7 * 1 * 5 = 35.
    expect(killXp(10, 'Legendary')).toBe(800);
    expect(killXp(7, 'Common')).toBe(35);
  });

  it('uses the real XP curve', () => {
    expect(xpToNextLevelFor(1)).toBeGreaterThan(0);
    expect(xpToNextLevelFor(100)).toBeGreaterThan(xpToNextLevelFor(50));
  });
});
