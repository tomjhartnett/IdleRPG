import { median, scoreAllSets } from './set-power';

describe('set power balance', () => {
  it('prints the table and keeps every set within 20% of the median', () => {
    const rows = scoreAllSets();
    const med = median(rows.map(r => r.score));
    const lines = rows.map(r =>
      `${r.name.padEnd(22)} dps ${(r.dpsGain * 100).toFixed(1).padStart(6)}%  ehp ${(r.ehpGain * 100).toFixed(1).padStart(6)}%  util ${(r.utility * 100).toFixed(1).padStart(5)}%  score ${(r.score * 100).toFixed(1).padStart(6)}%  vs median ${((r.score / med - 1) * 100).toFixed(0)}%`);
    console.log('SET POWER (median ' + (med * 100).toFixed(1) + '%)\n' + lines.join('\n'));
    expect(rows.length).toBe(7);
    for (const r of rows) {
      expect(Math.abs(r.score / med - 1)).toBeLessThanOrEqual(0.2, r.name);
    }
  });
});
