import { runSimulation } from './sim-engine';
import { SimConfig, SimResult } from './sim-types';

/**
 * Late-game run to L250 (fu-110): does Research pay between L150 and L250?
 * Opt-in scratch spec, skipped unless Karma gets '--late-game' or '--balance-report'
 * (same gate as late-game.spec.ts). Smithing is on in both variants, default smith policy.
 * Seeds / variants come from --late-seeds / --late-variants.
 */

const LATE_TARGET = 250;
const ALL_SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LATE_MAX_FIGHTS = 600_000;

const args: string[] = (window as any).__karma__?.config?.args ?? [];
const REPORT = args.includes('--balance-report');
const ENABLED = args.includes('--late-game') || REPORT;

const argList = (name: string): string[] | null => {
  const a = args.find(x => x.startsWith(`--${name}=`));
  return a ? a.slice(name.length + 3).split(',').map(x => x.trim()).filter(Boolean) : null;
};
const seedSubset = argList('late-seeds')?.map(Number).filter(n => Number.isFinite(n));
const LATE_SEEDS = seedSubset?.length ? seedSubset : ALL_SEEDS;
const variantSubset = argList('late-variants');

const ALL_VARIANTS: Array<[string, Partial<SimConfig>]> = [
  ['research on', {}],
  ['no research', { spendResearch: false }]
];
const VALID_LABELS = ALL_VARIANTS.map(([l]) => l);
const unknownVariants = (variantSubset ?? []).filter(v => !VALID_LABELS.includes(v));
if (unknownVariants.length) {
  throw new Error(`Unknown LATE_VARIANTS name(s): ${unknownVariants.join(', ')}. Valid labels: ${VALID_LABELS.join(', ')}`);
}
const VARIANTS = variantSubset?.length ? ALL_VARIANTS.filter(([l]) => variantSubset.includes(l)) : ALL_VARIANTS;

const line = (text = ''): void => console.log(`[LATE250] ${text}`);
const lv = (v: number | null) => (v === null ? '-' : String(v));

(ENABLED ? describe : xdescribe)('Late-game run to L250', () => {
  beforeAll(() => {
    line(`target L${LATE_TARGET}, seeds ${LATE_SEEDS.join(',')}, maxFights ${LATE_MAX_FIGHTS}`);
  });

  for (const [label, overrides] of VARIANTS) {
    for (const seed of LATE_SEEDS) {
      it(`${label} seed ${seed} to L${LATE_TARGET}`, () => {
        const r: SimResult = runSimulation({
          targetLevel: LATE_TARGET, maxFights: LATE_MAX_FIGHTS, sampleEveryFights: REPORT ? 25 : 0, seed, ...overrides
        });
        line(
          `${label.padEnd(12)} seed ${String(seed).padEnd(3)} reached=${r.reachedTarget} peak=${r.highestLevel} ` +
          `fights=${r.totalFights} rebirths=${r.rebirths} gold=${r.goldEarned} dps=${Math.round(r.finalStats.dps)} ` +
          `research=${lv(r.firstResearchLevel)} ms=${Math.round(r.computeMs)}`
        );
        if (REPORT) {
          const band = (a: number, b: number) =>
            Object.entries(r.fightsAtLevel).reduce((n, [k, v]) => (+k >= a && +k <= b ? n + v : n), 0);
          const at200 = r.samples.find(x => x.level >= 200);
          line(
            `${label.padEnd(12)} seed ${String(seed).padEnd(3)} L200 bands 1-49=${band(1, 49)} 50-99=${band(50, 99)} ` +
            `100-149=${band(100, 149)} 150-199=${band(150, 199)} total=${band(1, 199)} ` +
            `sec@L200=${at200 ? at200.timeSeconds : '-'} fight@L200=${at200 ? at200.fight : '-'}`
          );
        }
        expect(r.highestLevel).toBeGreaterThan(0);
      }, 600_000);
    }
  }
});
