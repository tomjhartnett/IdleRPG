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
const ALL_SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LATE_MAX_FIGHTS = 600_000;

const args: string[] = (window as any).__karma__?.config?.args ?? [];
const ENABLED = args.includes('--late-game') || args.includes('--balance-report');

// Optional subset: karma.conf.js passes env LATE_SEEDS / LATE_VARIANTS as --late-seeds=1,2 /
// --late-variants=both on,neither. Unset means all seeds and all variants.
const argList = (name: string): string[] | null => {
  const a = args.find(x => x.startsWith(`--${name}=`));
  return a ? a.slice(name.length + 3).split(',').map(x => x.trim()).filter(Boolean) : null;
};
const seedSubset = argList('late-seeds')?.map(Number).filter(n => Number.isFinite(n));
const LATE_SEEDS = seedSubset?.length ? seedSubset : ALL_SEEDS;
const variantSubset = argList('late-variants');
// LATE_POLICY env -> --late-policy=spread|weapon-first. Unset keeps the sim default (spread).
const policyArg = argList('late-policy')?.[0];
if (policyArg !== undefined && policyArg !== 'spread' && policyArg !== 'weapon-first') {
  throw new Error(`Unknown LATE_POLICY '${policyArg}'. Valid: spread, weapon-first`);
}
const LATE_POLICY: 'spread' | 'weapon-first' = (policyArg as 'spread' | 'weapon-first' | undefined) ?? 'spread';

const ALL_VARIANTS: Array<[string, Partial<SimConfig>]> = [
  ['both on', {}],
  ['no smithing', { spendSmithing: false }],
  ['no research', { spendResearch: false }],
  ['neither', { spendSmithing: false, spendResearch: false }]
];
const VALID_LABELS = ALL_VARIANTS.map(([l]) => l);
const unknownVariants = (variantSubset ?? []).filter(v => !VALID_LABELS.includes(v));
if (unknownVariants.length) {
  throw new Error(`Unknown LATE_VARIANTS name(s): ${unknownVariants.join(', ')}. Valid labels: ${VALID_LABELS.join(', ')}`);
}
const VARIANTS = variantSubset?.length ? ALL_VARIANTS.filter(([l]) => variantSubset.includes(l)) : ALL_VARIANTS;

function line(text = ''): void {
  console.log(`[LATE] ${text}`);
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
}

const lv = (v: number | null) => (v === null ? '-' : String(v));

(ENABLED ? describe : xdescribe)('Late-game run', () => {
  const all: Record<string, SimResult[]> = {};

  beforeAll(() => {
    line(`target L${LATE_TARGET}, seeds ${LATE_SEEDS.join(',')}, maxFights ${LATE_MAX_FIGHTS}, smithPolicy ${LATE_POLICY}`);
  });

  // One it per variant x seed: each finishes on its own so Karma hears from the browser between units
  // (browserNoActivityTimeout is 5 min and a sync run blocks the page).
  for (const [label, overrides] of VARIANTS) {
    for (const seed of LATE_SEEDS) {
      it(`${label} seed ${seed} to L${LATE_TARGET}`, () => {
        const r = runSimulation({
          targetLevel: LATE_TARGET, maxFights: LATE_MAX_FIGHTS, sampleEveryFights: 0, seed, smithPolicy: LATE_POLICY, ...overrides
        });
        (all[label] ??= []).push(r);
        line(
          `${label.padEnd(12)} seed ${String(seed).padEnd(3)} reached=${r.reachedTarget} peak=${r.highestLevel} ` +
          `fights=${r.totalFights} rebirths=${r.rebirths} gold=${r.goldEarned} dps=${Math.round(r.finalStats.dps)} ` +
          `reinf=${lv(r.firstReinforceLevel)} research=${lv(r.firstResearchLevel)} ms=${Math.round(r.computeMs)}`
        );
        expect(r.highestLevel).toBeGreaterThan(0);
      }, 600_000);
    }
  }

  afterAll(() => {
    line('variant       reached  peak(med)  fights(med)  rebirths(med)  gold(med)  dps(med)  1st-reinf  1st-research  ms(sum)');
    for (const [label] of VARIANTS) {
      const rs = all[label] ?? [];
      if (!rs.length) { continue; }
      const mid = (f: (r: SimResult) => number | null, none = 9999) => {
        const m = median(rs.map(r => f(r) ?? none));
        return m === none ? null : m;
      };
      line(
        label.padEnd(14) +
        `${rs.filter(r => r.reachedTarget).length}/${rs.length}`.padEnd(9) +
        String(median(rs.map(r => r.highestLevel))).padEnd(11) +
        String(median(rs.map(r => r.totalFights))).padEnd(13) +
        String(median(rs.map(r => r.rebirths))).padEnd(15) +
        String(median(rs.map(r => r.goldEarned))).padEnd(11) +
        String(Math.round(median(rs.map(r => r.finalStats.dps)))).padEnd(10) +
        lv(mid(r => r.firstReinforceLevel)).padEnd(11) +
        lv(mid(r => r.firstResearchLevel)).padEnd(14) +
        Math.round(rs.reduce((s, r) => s + r.computeMs, 0))
      );
    }
    const w = new Map<string, number>();
    Object.values(all).flat().forEach(r => r.warnings.forEach(x => {
      const k = x.replace(/d+(.d+)?/g, 'N');
      w.set(k, (w.get(k) ?? 0) + 1);
    }));
    line(w.size ? 'warnings:' : 'warnings: none');
    [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([k, n]) => line(`  x${n} ${k}`));
  });
});
