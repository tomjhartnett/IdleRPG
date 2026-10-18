import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/**
 * Tracks each rebirth run so the player can see whether a reforge actually helped.
 *
 * The central complaint about the rebirth loop is that it is illegible: you lose your
 * level and gear, and nothing tells you the next run is faster. This service records
 * enough per-run history to answer that directly — "you reached your previous record 31%
 * faster" — which is the single comparison that makes the loop make sense.
 *
 * Time is tracked in simulated combat seconds supplied by the caller, not wall clock, so
 * it stays meaningful under Fast Mode and across page pauses.
 */

export interface RunRecord {
  /** 1-based index of the run. */
  runNumber: number;
  /** Weapon tier the run started with, e.g. "Legendary" or "Mythic +2". */
  startingWeaponTier: string;
  startingDps: number;
  startingLevel: number;
  /** Highest level reached during the run. */
  peakLevel: number;
  /** Seconds of combat elapsed during the run. */
  durationSeconds: number;
  /**
   * Seconds taken to match the previous run's peak level, or null if the run ended
   * before matching it (or there was no previous record).
   */
  secondsToBeatPreviousPeak: number | null;
  kills: number;
}

/** The comparison shown right after a rebirth completes. */
export interface RecoveryComparison {
  previousPeak: number;
  previousTimeToPeak: number;
  currentTimeToPeak: number;
  /** Positive = faster than last run. */
  percentFaster: number;
}

/** Run records kept in memory and in the save (oldest dropped first). */
const MAX_RUN_HISTORY = 100;

@Injectable({
  providedIn: 'root'
})
export class RunHistoryService {
  private historySubject = new BehaviorSubject<RunRecord[]>([]);
  private recoverySubject = new BehaviorSubject<RecoveryComparison | null>(null);

  /** Live state for the run in progress. */
  private currentRunStartSeconds = 0;
  private currentRunKills = 0;
  private currentPeakLevel = 1;
  private currentStartingDps = 0;
  private currentStartingLevel = 1;
  private currentStartingTier = 'Common';
  private matchedPreviousPeakAtSeconds: number | null = null;

  /** Total combat seconds elapsed, supplied by the combat manager. */
  private elapsedSeconds = 0;

  getHistory(): Observable<RunRecord[]> {
    return this.historySubject.asObservable();
  }

  getHistoryValue(): RunRecord[] {
    return this.historySubject.value;
  }

  /** Emits once after each rebirth, then null when acknowledged. */
  getRecoveryComparison(): Observable<RecoveryComparison | null> {
    return this.recoverySubject.asObservable();
  }

  dismissRecoveryComparison(): void {
    this.recoverySubject.next(null);
  }

  get previousRun(): RunRecord | null {
    const history = this.historySubject.value;
    return history.length ? history[history.length - 1] : null;
  }

  /** The best peak level across all completed runs. */
  get bestPeakLevel(): number {
    return this.historySubject.value.reduce((best, r) => Math.max(best, r.peakLevel), 0);
  }

  /** Begin tracking a new run. Called on new game and after each rebirth. */
  startRun(startingLevel: number, startingDps: number, startingWeaponTier: string): void {
    this.currentRunStartSeconds = this.elapsedSeconds;
    this.currentRunKills = 0;
    this.currentPeakLevel = startingLevel;
    this.currentStartingLevel = startingLevel;
    this.currentStartingDps = startingDps;
    this.currentStartingTier = startingWeaponTier;
    this.matchedPreviousPeakAtSeconds = null;
  }

  /** Advance the combat clock. Call with the seconds a fight consumed. */
  advanceTime(seconds: number): void {
    this.elapsedSeconds += seconds;
  }

  /** Record a kill and the level it left the player at. */
  recordKill(playerLevel: number): void {
    this.currentRunKills++;

    if (playerLevel > this.currentPeakLevel) {
      this.currentPeakLevel = playerLevel;
    }

    // Note the moment this run matched the previous run's peak - that is the fair
    // like-for-like comparison point between runs.
    const previous = this.previousRun;
    if (
      previous &&
      this.matchedPreviousPeakAtSeconds === null &&
      playerLevel >= previous.peakLevel
    ) {
      this.matchedPreviousPeakAtSeconds = this.currentRunSeconds;
    }
  }

  /** Total combat seconds across every run (the whole save). */
  get totalSeconds(): number {
    return this.elapsedSeconds;
  }

  /** Seconds elapsed in the current run. */
  get currentRunSeconds(): number {
    return this.elapsedSeconds - this.currentRunStartSeconds;
  }

  get currentPeak(): number {
    return this.currentPeakLevel;
  }

  /**
   * Close out the current run and start recording a comparison.
   * Called immediately before the rebirth replaces the player.
   */
  completeRun(): RunRecord {
    const previous = this.previousRun;

    const record: RunRecord = {
      runNumber: this.historySubject.value.length + 1,
      startingWeaponTier: this.currentStartingTier,
      startingDps: this.currentStartingDps,
      startingLevel: this.currentStartingLevel,
      peakLevel: this.currentPeakLevel,
      durationSeconds: this.currentRunSeconds,
      secondsToBeatPreviousPeak: this.matchedPreviousPeakAtSeconds,
      kills: this.currentRunKills
    };

    this.historySubject.next([...this.historySubject.value, record].slice(-MAX_RUN_HISTORY));

    // Only publish a comparison when there is a like-for-like measurement: this run
    // reached the previous run's peak, and the previous run recorded how long that took.
    if (
      previous &&
      record.secondsToBeatPreviousPeak !== null &&
      previous.durationSeconds > 0
    ) {
      const previousTime = previous.durationSeconds;
      const currentTime = record.secondsToBeatPreviousPeak;
      const percentFaster = ((previousTime - currentTime) / previousTime) * 100;

      this.recoverySubject.next({
        previousPeak: previous.peakLevel,
        previousTimeToPeak: Math.round(previousTime),
        currentTimeToPeak: Math.round(currentTime),
        percentFaster: Math.round(percentFaster)
      });
    }

    return record;
  }

  /** Wipe all history. Called on new game. */
  reset(): void {
    this.historySubject.next([]);
    this.recoverySubject.next(null);
    this.elapsedSeconds = 0;
    this.currentRunStartSeconds = 0;
    this.currentRunKills = 0;
    this.currentPeakLevel = 1;
    this.currentStartingDps = 0;
    this.currentStartingLevel = 1;
    this.currentStartingTier = 'Common';
    this.matchedPreviousPeakAtSeconds = null;
  }

  // ---- persistence ----

  getSaveData(): { history: RunRecord[]; elapsedSeconds: number } {
    return {
      history: this.historySubject.value,
      elapsedSeconds: this.elapsedSeconds
    };
  }

  loadSaveData(data: { history?: RunRecord[]; elapsedSeconds?: number } | undefined): void {
    this.historySubject.next(data?.history ?? []);
    this.elapsedSeconds = data?.elapsedSeconds ?? 0;
    this.currentRunStartSeconds = this.elapsedSeconds;
    this.recoverySubject.next(null);
  }
}
