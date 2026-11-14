// Timing driver (NOT RUN by a2-6: another lane had a browser open and the pool was full).
// Run only when nothing else heavy runs. Dev build must exist:
//   npx ng build --configuration development --output-path tools/audit/out/dist
// Then: node docs/audit/2026-11/a2-6/drivers/timing.mjs > docs/audit/2026-11/a2-6/timing.json
// Measures, per speed (1x and 5x), 30 s windows on the `late` preset: main-thread TaskDuration, ScriptDuration,
// LayoutDuration, RecalcStyleDuration per real second and per 100 ms tick, plus DOM node count before/after.
import { openGame } from '../../../../../tools/audit/lib.mjs';

const WINDOW_MS = 30000;
const results = {};
for (const speed of [1, 5]) {
  const g = await openGame({ state: 'late', viewport: '1366x768', outDir: 'tools/audit/out/a2-6' });
  try {
    if (speed === 5) await g.setFast(true);
    await new Promise((r) => setTimeout(r, 5000)); // settle
    const cdp = await g.page.context().newCDPSession(g.page);
    await cdp.send('Performance.enable');
    const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const nodes = () => g.ev('document.getElementsByTagName("*").length');
    const n0 = await nodes();
    const a = await m();
    await new Promise((r) => setTimeout(r, WINDOW_MS));
    const b = await m();
    const n1 = await nodes();
    const secs = WINDOW_MS / 1000;
    const per = (k) => Math.round(((b[k] - a[k]) / secs) * 1000 * 10) / 10; // ms per real second
    results[`${speed}x`] = {
      taskMsPerSec: per('TaskDuration'), scriptMsPerSec: per('ScriptDuration'),
      layoutMsPerSec: per('LayoutDuration'), styleMsPerSec: per('RecalcStyleDuration'),
      msPerTick100: Math.round(per('TaskDuration')) / 10, // the loop is a fixed 100 ms interval
      domNodes: [n0, n1], jsHeapMB: Math.round(b.JSHeapUsedSize / 1e5) / 10,
      consoleErrors: g.consoleErrors().length,
    };
  } finally { await g.close(); }
}
console.log(JSON.stringify(results, null, 1));
