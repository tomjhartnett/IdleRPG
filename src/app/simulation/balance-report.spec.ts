import { classParity, reforgeLoop, runSimulation } from './sim-engine';
import { SimConfig, SimResult } from './sim-types';

/**
 * Balance report.
 *
 * This is not a pass/fail suite - sim-engine.spec.ts holds the assertions. This
 * runs a spread of configurations and prints a readable report to the Karma log so
 * balance changes can be eyeballed without launching the game. It is fast enough
 * (a few hundred ms) to leave switched on.
 *
 * Read it with:  BALANCE_REPORT=1 npx ng test --watch=false 2>&1 | grep "\[BALANCE\]"
 */

function line(text = ''): void {
  console.log(`[BALANCE] ${text}`);
}

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

function summarise(label: string, r: SimResult): void {
  const winRate = r.wins / Math.max(1, r.totalFights);
  line(
    `${label.padEnd(22)} peak L${String(r.highestLevel).padEnd(4)} ` +
    `fights ${String(r.totalFights).padEnd(6)} ` +
    `win ${pct(winRate).padEnd(7)} ` +
    `rebirths ${String(r.rebirths).padEnd(5)} ` +
    `gold ${String(r.goldEarned).padEnd(8)} ` +
    `dps ${r.finalStats.dps.toFixed(0).padEnd(8)} ` +
    `${r.computeMs}ms`
  );
}

const ENABLED = ((window as any).__karma__?.config?.args ?? []).includes('--balance-report');

// Off by default (heavy sims, console noise, broke the coverage run - TEST-1/TEST-3).
// Run:  BALANCE_REPORT=1 npx ng test --watch=false 2>&1 | grep "[BALANCE]"
(ENABLED ? describe : xdescribe)('Balance report', () => {
  const BASE: Partial<SimConfig> = {
    targetLevel: 60,
    maxFights: 40_000,
    sampleEveryFights: 250
  };

  it('prints a progression report across seeds', () => {
    line('='.repeat(100));
    line('PROGRESSION - target level 60, auto mode on');
    line('='.repeat(100));

    const results = [1, 2, 3, 4, 5].map(seed =>
      runSimulation({ ...BASE, seed })
    );

    results.forEach(r => summarise(`seed ${r.config.seed}`, r));

    const reached = results.filter(r => r.reachedTarget).length;
    line(`reached target: ${reached}/${results.length}`);
    line(`median peak level: ${median(results.map(r => r.highestLevel))}`);
    line(`median rebirths:   ${median(results.map(r => r.rebirths))}`);
    line(`median fights:     ${median(results.map(r => r.totalFights))}`);

    expect(results.length).toBe(5);
  });

  it('prints the effect of each progression system', () => {
    line('');
    line('='.repeat(100));
    line('SYSTEM CONTRIBUTION - seed 42, target level 60');
    line('='.repeat(100));

    const seed = 42;
    const variants: Array<[string, Partial<SimConfig>]> = [
      ['everything on', {}],
      ['no research', { spendResearch: false }],
      ['no smithing', { spendSmithing: false }],
      ['no auto-equip', { autoEquip: false }],
      ['no auto mode', { autoMode: false }]
    ];

    variants.forEach(([label, overrides]) => {
      summarise(label, runSimulation({ ...BASE, seed, ...overrides }));
    });

    expect(true).toBe(true);
  });

  it('prints the early-game economy curve', () => {
    line('');
    line('='.repeat(100));
    line('EARLY ECONOMY - seed 7, first 40 samples');
    line('='.repeat(100));
    line('fight   time(s)  level  gold     dps       rebirths');

    const r = runSimulation({ ...BASE, seed: 7, sampleEveryFights: 25 });
    r.samples.slice(0, 40).forEach(s => {
      line(
        `${String(s.fight).padEnd(8)}${String(s.timeSeconds).padEnd(9)}` +
        `${String(s.level).padEnd(7)}${String(s.gold).padEnd(9)}` +
        `${s.dps.toFixed(0).padEnd(10)}${s.rebirths}`
      );
    });

    expect(r.samples.length).toBeGreaterThan(0);

    // First purchase of each sink, per seed (targets: reinforce ~8-10, research ~20).
    const runs = [1, 2, 3, 4, 5].map(seed => runSimulation({ ...BASE, seed, targetLevel: 40, sampleEveryFights: 0 }));
    const lv = (v: number | null) => v === null ? '-' : String(v);
    line('first reinforce at level (seeds 1-5): ' + runs.map(x => lv(x.firstReinforceLevel)).join(' / '));
    line('first research at level (seeds 1-5):  ' + runs.map(x => lv(x.firstResearchLevel)).join(' / '));
  });

  it('prints the risk policy comparison', () => {
    line('');
    line('='.repeat(100));
    line('RISK POLICY - target level 60, mean of seeds 1-5');
    line('='.repeat(100));
    line('policy       lootRate   peak   fights  win%    deaths  tiers');

    (['Safe', 'Balanced', 'Aggressive', 'Reckless'] as const).forEach(policy => {
      const results = [1, 2, 3, 4, 5].map(seed =>
        runSimulation({ ...BASE, seed, riskPolicy: policy }));

      const mean = (pick: (r: SimResult) => number) =>
        results.reduce((s, r) => s + pick(r), 0) / results.length;

      const tiers: Record<string, number> = {};
      results.forEach(r => Object.entries(r.fightsByTier).forEach(([t, n]) => {
        tiers[t] = (tiers[t] ?? 0) + n;
      }));
      const totalFights = Object.values(tiers).reduce((a, b) => a + b, 0) || 1;
      const tierSummary = ['Weak', 'Standard', 'Strong', 'Elite', 'Nemesis']
        .map(t => `${t[0]}${Math.round(((tiers[t] ?? 0) / totalFights) * 100)}%`)
        .join(' ');

      line(
        `${policy.padEnd(13)}` +
        `${mean(r => r.lootRate).toFixed(4).padEnd(11)}` +
        `${Math.round(mean(r => r.highestLevel)).toString().padEnd(7)}` +
        `${Math.round(mean(r => r.totalFights)).toString().padEnd(8)}` +
        `${(mean(r => r.wins / Math.max(1, r.totalFights)) * 100).toFixed(1).padEnd(8)}` +
        `${Math.round(mean(r => r.deaths)).toString().padEnd(8)}` +
        tierSummary
      );
    });

    expect(true).toBe(true);
  });

  it('prints every balance warning the engine raised', () => {
    line('');
    line('='.repeat(100));
    line('WARNINGS');
    line('='.repeat(100));

    const seen = new Map<string, number>();

    [1, 2, 3, 4, 5, 42, 7].forEach(seed => {
      runSimulation({ ...BASE, seed }).warnings.forEach(w => {
        // Collapse seed-specific numbers so repeats group together.
        const key = w.replace(/\d+(\.\d+)?/g, 'N');
        seen.set(key, (seen.get(key) ?? 0) + 1);
      });
    });

    if (!seen.size) {
      line('none');
    } else {
      [...seen.entries()]
        .sort((a, b) => b[1] - a[1])
        .forEach(([w, count]) => line(`x${count}  ${w}`));
    }

    expect(true).toBe(true);
  });
  it('prints CLASS PARITY (wall and fights to 60 per class, seeds 1-3)', () => {
    line('');
    line('='.repeat(100));
    line('CLASS PARITY - Balanced, rank 0, median of seeds 1-5');
    line('='.repeat(100));
    line('class    wall(median)  per seed        fights-to-60(median)  per seed');
    for (const r of classParity([1, 2, 3, 4, 5])) {
      line(r.playerClass.padEnd(9) + String(r.wallMedian).padEnd(14) + r.walls.join(' / ').padEnd(16) +
        String(r.fightsMedian).padEnd(22) + r.fightsTo60.join(' / '));
    }
    expect(true).toBe(true);
  });

  it('prints the REFORGE LOOP (wall per rank, fights per run, % of fights to the old wall)', () => {
    line('');
    line('='.repeat(100));
    line('REFORGE LOOP - Balanced, reforge after 250 fights without a level, median of seeds 1-5');
    line('fights-to-wall: fights the run took to first reach its own wall.');
    line('to-old-wall: fights this run took to reach the previous wall, as a share of the fights');
    line('the previous run needed for it (50% = twice as fast).');
    line('='.repeat(100));
    line('rank   wall   per seed                 fights-to-wall(median)  to-old-wall');

    const rows = reforgeLoop([1, 2, 3, 4, 5], 6);
    rows.forEach(r => line(
      String(r.rank).padEnd(7) + String(r.wallMedian).padEnd(7) + r.walls.join(' / ').padEnd(25) +
      String(median(r.fightsToWall)).padEnd(24) + (r.rank === 0 ? '-' : pct(r.prevWallRatio))
    ));

    expect(rows.length).toBe(6);
  });
});

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
