import { runSimulation } from './sim-engine';
import { SimConfig, SimResult } from './sim-types';

/**
 * Late-game balance run (B35 / PLAY-10). Opt-in scratch spec, not an assertion suite.
 *
 * Runs to LATE_TARGET with smithing and research on/off over LATE_SEEDS and prints a
 * compact report tagged [LATE]. Skipped unless Karma gets '--late-game' or (fallback,
 * since karma.conf.js only plumbs BALANCE_REPORT) '--balance-report'. With the fallback,
 * use --include so the whole suite is not run with it. See tools/sim/README.md.
 */

const LATE_TARGET = 150;
const LATE_SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LATE_MAX_FIGHTS = 600_000;

const args: string[] = (window as any).__karma__?.config?.args ?? [];
const ENABLED = args.includes('--late-game') || args.includes('--balance-report');

const VARIANTS: Array<[string, Partial<SimConfig>]> = [
  ['both on', {}],
  ['no smithing', { spendSmithing: false }],
  ['no research', { spendResearch: false }],
  ['neither', { spendSmithing: false, spendResearch: false }]
];

function line(text = ''): void {
  console.log(`[LATE] ${text}`);
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
}

const lv = (v: number | null) => (v === null ? '-' : String(v));

(ENABLED ? describe : xdescribe)('Late-game run', () => {
  it(`simulates to level ${LATE_TARGET} over ${LATE_SEEDS.length} seeds`, () => {
    line(`target L${LATE_TARGET}, seeds ${LATE_SEEDS.join(',')}, maxFights ${LATE_MAX_FIGHTS}`);
    line('variant       reached  peak(med)  fights(med)  rebirths(med)  gold(med)  dps(med)  1st-reinf  1st-research  ms(sum)');

    const all: Record<string, SimResult[]> = {};
    for (const [label, overrides] of VARIANTS) {
      const rs = LATE_SEEDS.map(seed => runSimulation({
        targetLevel: LATE_TARGET, maxFights: LATE_MAX_FIGHTS, sampleEveryFights: 0, seed, ...overrides
      }));
      all[label] = rs;
      line(
        label.padEnd(14) +
        `${rs.filter(r => r.reachedTarget).length}/${rs.length}`.padEnd(9) +
        String(median(rs.map(r => r.highestLevel))).padEnd(11) +
        String(median(rs.map(r => r.totalFights))).padEnd(13) +
        String(median(rs.map(r => r.rebirths))).padEnd(15) +
        String(median(rs.map(r => r.goldEarned))).padEnd(11) +
        String(Math.round(median(rs.map(r => r.finalStats.dps)))).padEnd(10) +
        String(lv(median(rs.map(r => r.firstReinforceLevel ?? 9999)) === 9999 ? null : median(rs.map(r => r.firstReinforceLevel ?? 9999)))).padEnd(11) +
        String(lv(median(rs.map(r => r.firstResearchLevel ?? 9999)) === 9999 ? null : median(rs.map(r => r.firstResearchLevel ?? 9999)))).padEnd(14) +
        rs.reduce((s, r) => s + r.computeMs, 0)
      );
    }

    line('per seed peak level (seeds in order):');
    for (const [label] of VARIANTS) {
      line(`  ${label.padEnd(12)} ${all[label].map(r => r.highestLevel).join(' / ')}`);
    }
    line('per seed first reinforce / first research level, both on:');
    line('  ' + all['both on'].map(r => `${lv(r.firstReinforceLevel)}/${lv(r.firstResearchLevel)}`).join('  '));

    const w = new Map<string, number>();
    Object.values(all).flat().forEach(r => r.warnings.forEach(x => {
      const k = x.replace(/\d+(\.\d+)?/g, 'N');
      w.set(k, (w.get(k) ?? 0) + 1);
    }));
    line(w.size ? 'warnings:' : 'warnings: none');
    [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([k, n]) => line(`  x${n} ${k}`));

    expect(Object.keys(all).length).toBe(VARIANTS.length);
  });
});
