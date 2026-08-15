import { RunHistoryService } from './run-history.service';
import { estimateRecoverySeconds, formatDuration } from '../models/rebirth-preview.model';

/**
 * Run history exists to answer one question: did that rebirth actually help?
 * These tests pin the measurement so the answer stays honest.
 */
describe('RunHistoryService', () => {
  let service: RunHistoryService;

  beforeEach(() => {
    service = new RunHistoryService();
  });

  /** Simulate a run reaching `peak` over `seconds`, then rebirthing. */
  function playRun(peak: number, seconds: number, startLevel = 1, dps = 100): void {
    service.startRun(startLevel, dps, 'Common');
    for (let level = startLevel; level <= peak; level++) {
      service.advanceTime(seconds / Math.max(1, peak - startLevel + 1));
      service.recordKill(level);
    }
    service.completeRun();
  }

  it('starts with no history', () => {
    expect(service.getHistoryValue()).toEqual([]);
    expect(service.previousRun).toBeNull();
    expect(service.bestPeakLevel).toBe(0);
  });

  it('records a completed run', () => {
    playRun(10, 100);

    const history = service.getHistoryValue();
    expect(history.length).toBe(1);
    expect(history[0].runNumber).toBe(1);
    expect(history[0].peakLevel).toBe(10);
    expect(history[0].kills).toBe(10);
  });

  it('tracks the best peak across runs', () => {
    playRun(10, 100);
    playRun(25, 100);
    playRun(18, 100);

    expect(service.bestPeakLevel).toBe(25);
  });

  it('does not publish a comparison after the first run', () => {
    let comparison: any = 'unset';
    service.getRecoveryComparison().subscribe(c => comparison = c);

    playRun(10, 100);

    expect(comparison).toBeNull();
  });

  it('reports how much faster the second run reached the first run peak', () => {
    let comparison: any = null;
    service.getRecoveryComparison().subscribe(c => comparison = c);

    // Run 1: reaches level 10 in 100 seconds.
    playRun(10, 100);

    // Run 2: reaches level 10 in 50 seconds, then keeps going.
    service.startRun(1, 200, 'Uncommon');
    for (let level = 1; level <= 10; level++) {
      service.advanceTime(5);
      service.recordKill(level);
    }
    service.completeRun();

    expect(comparison).not.toBeNull();
    expect(comparison.previousPeak).toBe(10);
    expect(comparison.previousTimeToPeak).toBe(100);
    expect(comparison.currentTimeToPeak).toBe(50);
    expect(comparison.percentFaster).toBe(50);
  });

  it('reports a negative percentage when a run is slower', () => {
    let comparison: any = null;
    service.getRecoveryComparison().subscribe(c => comparison = c);

    playRun(10, 100);

    // Run 2 takes 200s to reach the same peak.
    service.startRun(1, 50, 'Common');
    for (let level = 1; level <= 10; level++) {
      service.advanceTime(20);
      service.recordKill(level);
    }
    service.completeRun();

    expect(comparison.percentFaster).toBe(-100);
  });

  it('publishes no comparison when the run never matched the previous peak', () => {
    let comparison: any = 'unset';
    service.getRecoveryComparison().subscribe(c => comparison = c);

    playRun(30, 100);

    // Run 2 stalls well short of 30.
    service.startRun(1, 10, 'Common');
    for (let level = 1; level <= 5; level++) {
      service.advanceTime(10);
      service.recordKill(level);
    }
    service.completeRun();

    expect(comparison).toBeNull();
  });

  it('measures each run independently rather than cumulative time', () => {
    playRun(10, 100);
    playRun(10, 40);

    const [first, second] = service.getHistoryValue();
    expect(first.durationSeconds).toBeCloseTo(100, 0);
    expect(second.durationSeconds).toBeCloseTo(40, 0);
  });

  it('round-trips through save data', () => {
    playRun(12, 80);
    const saved = service.getSaveData();

    const restored = new RunHistoryService();
    restored.loadSaveData(saved);

    expect(restored.getHistoryValue().length).toBe(1);
    expect(restored.bestPeakLevel).toBe(12);
  });

  it('treats missing save data as a fresh history', () => {
    service.loadSaveData(undefined);
    expect(service.getHistoryValue()).toEqual([]);
  });

  it('clears everything on reset', () => {
    playRun(10, 100);
    service.reset();

    expect(service.getHistoryValue()).toEqual([]);
    expect(service.bestPeakLevel).toBe(0);
    expect(service.currentRunSeconds).toBe(0);
  });
});

describe('rebirth preview maths', () => {
  it('scales recovery time by the DPS improvement', () => {
    expect(estimateRecoverySeconds(100, 100, 200)).toBe(50);
    expect(estimateRecoverySeconds(100, 100, 400)).toBe(25);
  });

  it('caps the promised speedup so a huge jump cannot promise the impossible', () => {
    // 100x the DPS does not mean 100x faster in practice.
    expect(estimateRecoverySeconds(100, 1, 100)).toBe(25);
  });

  it('predicts a slower run when DPS drops', () => {
    expect(estimateRecoverySeconds(100, 200, 100)).toBe(200);
  });

  it('returns null when there is nothing to extrapolate from', () => {
    expect(estimateRecoverySeconds(null, 100, 200)).toBeNull();
    expect(estimateRecoverySeconds(0, 100, 200)).toBeNull();
    expect(estimateRecoverySeconds(100, 0, 200)).toBeNull();
  });

  it('formats durations readably', () => {
    expect(formatDuration(null)).toBe('—');
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(125)).toBe('2m 05s');
    expect(formatDuration(600)).toBe('10m 00s');
  });
});
