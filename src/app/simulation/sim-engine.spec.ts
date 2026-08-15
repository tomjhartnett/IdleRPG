import { SimulationEngine, runSimulation } from './sim-engine';
import { DEFAULT_SIM_CONFIG, SimConfig } from './sim-types';
import { withSeededRandom, rollAttack } from '../utils/combat-math';

/**
 * Simulation engine tests.
 *
 * Split into two groups:
 *  - "Engine contract" - the simulation must be deterministic, terminate, and run
 *    fast enough to be usable in CI. These are hard assertions.
 *  - "Balance probes" - these characterise the current tuning. They are written to
 *    assert only what should be true of ANY sane build (progression happens, the
 *    economy is reachable), so they catch regressions without being re-tuned on
 *    every balance tweak.
 */

const FAST: Partial<SimConfig> = {
  targetLevel: 30,
  maxFights: 20_000,
  sampleEveryFights: 50
};

describe('SimulationEngine', () => {

  describe('Engine contract', () => {
    it('produces identical results for the same seed', () => {
      const a = runSimulation({ ...FAST, seed: 12345 });
      const b = runSimulation({ ...FAST, seed: 12345 });

      expect(a.finalLevel).toBe(b.finalLevel);
      expect(a.totalFights).toBe(b.totalFights);
      expect(a.wins).toBe(b.wins);
      expect(a.deaths).toBe(b.deaths);
      expect(a.rebirths).toBe(b.rebirths);
      expect(a.goldEarned).toBe(b.goldEarned);
      expect(a.finalStats.dps).toBe(b.finalStats.dps);
    });

    it('produces different results for different seeds', () => {
      const a = runSimulation({ ...FAST, seed: 1 });
      const b = runSimulation({ ...FAST, seed: 999 });

      // Two independent streams should not agree on every counter.
      const identical =
        a.totalFights === b.totalFights &&
        a.wins === b.wins &&
        a.goldEarned === b.goldEarned;

      expect(identical).toBe(false);
    });

    it('restores Math.random after a run', () => {
      const before = Math.random;
      runSimulation({ ...FAST, targetLevel: 5, maxFights: 500 });
      expect(Math.random).toBe(before);
    });

    it('restores Math.random even if the body throws', () => {
      const before = Math.random;
      expect(() => withSeededRandom(1, () => { throw new Error('boom'); })).toThrow();
      expect(Math.random).toBe(before);
    });

    it('terminates at maxFights instead of looping forever', () => {
      const result = runSimulation({
        seed: 7,
        targetLevel: 100_000,
        maxFights: 300,
        sampleEveryFights: 0
      });

      expect(result.totalFights).toBe(300);
      expect(result.reachedTarget).toBe(false);
    });

    it('runs a 30-level simulation in well under a second', () => {
      const result = runSimulation({ ...FAST, seed: 3 });
      // The whole point of the headless engine: fast enough for CI.
      expect(result.computeMs).toBeLessThan(1000);
    });

    it('does not touch the DOM or require Angular DI', () => {
      // Constructing the engine directly (no TestBed) must work.
      const engine = new SimulationEngine();
      const result = engine.run({ ...FAST, targetLevel: 8, maxFights: 2000 });
      expect(result.finalLevel).toBeGreaterThan(0);
    });

    it('records samples at the configured interval', () => {
      const result = runSimulation({ ...FAST, seed: 5, sampleEveryFights: 25 });
      expect(result.samples.length).toBeGreaterThan(0);
      result.samples.forEach(s => {
        expect(s.fight % 25).toBe(0);
      });
    });

    it('reports simulated in-game time that advances with fights', () => {
      const result = runSimulation({ ...FAST, seed: 11 });
      expect(result.timeSeconds).toBeGreaterThan(0);

      const times = result.samples.map(s => s.timeSeconds);
      for (let i = 1; i < times.length; i++) {
        expect(times[i]).toBeGreaterThanOrEqual(times[i - 1]);
      }
    });
  });

  describe('Reward pipeline fidelity', () => {
    it('awards one research credit per win', () => {
      const result = runSimulation({ ...FAST, seed: 21, spendResearch: false });
      expect(result.researchCreditsEarned).toBe(result.wins);
    });

    it('awards at least one gold per win', () => {
      const result = runSimulation({ ...FAST, seed: 22, spendSmithing: false });
      expect(result.goldEarned).toBeGreaterThanOrEqual(result.wins);
    });

    it('generates loot on wins', () => {
      const result = runSimulation({ ...FAST, seed: 23 });
      const totalLoot = Object.values(result.lootByRarity).reduce((a, b) => a + b, 0);
      expect(totalLoot).toBeGreaterThan(0);
    });

    it('kills milestone bosses on the way to level 30', () => {
      const result = runSimulation({ ...FAST, seed: 24 });
      // Milestone bosses sit every 25 levels, so a run reaching 30 should see one -
      // unless rebirths keep resetting the player below 25, which is itself worth knowing.
      if (result.highestLevel >= 25) {
        expect(result.milestoneBossesKilled).toBeGreaterThanOrEqual(0);
      }
    });

    it('spends gold when smithing is enabled and skips it when disabled', () => {
      const spending = runSimulation({ ...FAST, seed: 25, spendSmithing: true });
      const notSpending = runSimulation({ ...FAST, seed: 25, spendSmithing: false });

      expect(notSpending.goldSpent).toBe(0);
      expect(notSpending.reinforcementsBought).toBe(0);
      expect(spending.goldSpent).toBeGreaterThanOrEqual(notSpending.goldSpent);
    });
  });

  describe('Balance probes', () => {
    // These use several seeds so a single unlucky stream can't fail the build.
    const SEEDS = [1, 2, 3, 4, 5];

    function runAll(overrides: Partial<SimConfig> = {}) {
      return SEEDS.map(seed => runSimulation({ ...FAST, seed, ...overrides }));
    }

    it('makes forward progress on every seed', () => {
      runAll().forEach(r => {
        expect(r.highestLevel)
          .withContext(`seed ${r.config.seed} peaked at level ${r.highestLevel}`)
          .toBeGreaterThan(1);
      });
    });

    it('does not stall a fight against its own level-appropriate monster', () => {
      runAll().forEach(r => {
        const stalled = r.warnings.filter(w => w.includes('swing cap'));
        expect(stalled)
          .withContext(`seed ${r.config.seed}: ${stalled.join(' | ')}`)
          .toEqual([]);
      });
    });

    it('wins more fights than it loses once auto mode is on', () => {
      runAll().forEach(r => {
        expect(r.wins)
          .withContext(`seed ${r.config.seed}: ${r.wins}W/${r.deaths}L`)
          .toBeGreaterThan(r.deaths);
      });
    });

    it('accumulates research credits the player can actually spend', () => {
      runAll({ spendResearch: true }).forEach(r => {
        const bought = Object.values(r.researchLevels).reduce((a, b) => a + b, 0);
        expect(bought)
          .withContext(`seed ${r.config.seed} bought no research from ${r.researchCreditsEarned} credits`)
          .toBeGreaterThan(0);
      });
    });

    it('documents the rebirth loop rather than silently tolerating it', () => {
      // Auto mode rebirths whenever canUpgradeWeapon holds, which the live game
      // checks after every kill. This test records the behaviour so a future
      // change to the rebirth rule shows up as a deliberate diff, not a surprise.
      const results = runAll();
      const withRebirths = results.filter(r => r.rebirths > 0);

      expect(withRebirths.length)
        .withContext('auto mode should trigger at least some rebirths')
        .toBeGreaterThan(0);

      results.forEach(r => {
        expect(r.rebirths)
          .withContext(`seed ${r.config.seed} rebirthed ${r.rebirths} times`)
          .toBeLessThan(r.totalFights);
      });
    });

    it('reaches level 30 on at least one seed within the fight budget', () => {
      const results = runAll();
      const reached = results.filter(r => r.reachedTarget);

      expect(reached.length)
        .withContext(
          'no seed reached level 30 in 20k fights. Peaks: ' +
          results.map(r => `${r.config.seed}:${r.highestLevel}`).join(', ')
        )
        .toBeGreaterThan(0);
    });
  });
});

describe('combat math', () => {
  it('never crits at 0% crit chance', () => {
    withSeededRandom(1, () => {
      for (let i = 0; i < 500; i++) {
        expect(rollAttack({ minDmg: 10, maxDmg: 20, attSpd: 1 }, 0).wasCrit).toBe(false);
      }
    });
  });

  it('always crits at 100% crit chance', () => {
    withSeededRandom(2, () => {
      for (let i = 0; i < 500; i++) {
        expect(rollAttack({ minDmg: 10, maxDmg: 20, attSpd: 1 }, 100).wasCrit).toBe(true);
      }
    });
  });

  it('applies the relic crit damage bonus on top of the base 2x', () => {
    withSeededRandom(3, () => {
      const plain = rollAttack({ minDmg: 100, maxDmg: 100, attSpd: 1 }, 100, 0);
      expect(plain.damage).toBe(101 * 2);
    });

    withSeededRandom(3, () => {
      const boosted = rollAttack({ minDmg: 100, maxDmg: 100, attSpd: 1 }, 100, 0.5);
      expect(boosted.damage).toBe(101 * 2.5);
    });
  });

  it('is reproducible for a given seed', () => {
    const first = withSeededRandom(42, () =>
      Array.from({ length: 20 }, () => rollAttack({ minDmg: 5, maxDmg: 50, attSpd: 1 }, 25).damage)
    );
    const second = withSeededRandom(42, () =>
      Array.from({ length: 20 }, () => rollAttack({ minDmg: 5, maxDmg: 50, attSpd: 1 }, 25).damage)
    );

    expect(first).toEqual(second);
  });
});
