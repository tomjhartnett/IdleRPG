import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { GameEventsService } from './game-events.service';
import { RunHistoryService } from './run-history.service';

/** How the current run compares with the record pace for one boss level. */
export interface PaceComparison {
  level: number;
  /** Fastest-ever game-seconds to clear this boss level, or null if never cleared. */
  recordSeconds: number | null;
  /** This run's game-seconds to clear it, or null if not cleared yet this run. */
  currentSeconds: number | null;
  /** recordSeconds - currentSeconds: positive = ahead of the record pace. Null when either is missing. */
  delta: number | null;
}

export interface RecordsSave {
  highestLevel: number;
  highestReforgeRank: number;
  bestBossSeconds: Record<string, number>;
  longestWinStreak: number;
  totalKills: number;
  playSeconds: number;
}

/** Personal bests, kept per save slot. */
@Injectable({ providedIn: 'root' })
export class RecordsService {
  highestLevel = 1;
  highestReforgeRank = 0;
  /** Fastest game-seconds into a run to clear each boss level. */
  bestBossSeconds: Record<number, number> = {};
  longestWinStreak = 0;
  totalKills = 0;
  private storedPlaySeconds = 0;

  /** Current win streak (a record only once it beats longestWinStreak). */
  winStreak = 0;
  /** This run's boss clear times, cleared on rebirth. */
  private runBossSeconds: Record<number, number> = {};

  readonly changed$ = new BehaviorSubject<void>(undefined);

  constructor(events: GameEventsService, private runHistory: RunHistoryService) {
    events.events$.subscribe(e => {
      switch (e.type) {
        case 'kill':
          this.totalKills++;
          this.winStreak++;
          this.longestWinStreak = Math.max(this.longestWinStreak, this.winStreak);
          this.highestLevel = Math.max(this.highestLevel, Math.floor(e.monsterLevel));
          break;
        case 'death':
          this.winStreak = 0;
          break;
        case 'levelUp':
          this.highestLevel = Math.max(this.highestLevel, Math.floor(e.level));
          break;
        case 'bossClear': {
          const t = this.runHistory.currentRunSeconds;
          const inRun = this.runBossSeconds[e.level];
          if (inRun === undefined || t < inRun) this.runBossSeconds[e.level] = t;
          const best = this.bestBossSeconds[e.level];
          if (best === undefined || t < best) this.bestBossSeconds[e.level] = t;
          this.highestLevel = Math.max(this.highestLevel, Math.floor(e.level));
          break;
        }
        case 'rebirth':
          this.highestReforgeRank = Math.max(this.highestReforgeRank, e.reforgeRank);
          this.runBossSeconds = {};
          break;
        default:
          return;
      }
      this.storedPlaySeconds = this.playSeconds;
      this.changed$.next();
    });
  }

  /** Total game-seconds played across the save. */
  get playSeconds(): number {
    return Math.max(this.storedPlaySeconds, this.runHistory.totalSeconds);
  }

  /** Compare this run with the record pace for a boss level. */
  vsBest(level: number): PaceComparison {
    const recordSeconds = this.bestBossSeconds[level] ?? null;
    const currentSeconds = this.runBossSeconds[level] ?? null;
    const delta = recordSeconds !== null && currentSeconds !== null ? recordSeconds - currentSeconds : null;
    return { level, recordSeconds, currentSeconds, delta };
  }

  serialize(): RecordsSave {
    return {
      highestLevel: this.highestLevel,
      highestReforgeRank: this.highestReforgeRank,
      bestBossSeconds: { ...this.bestBossSeconds },
      longestWinStreak: this.longestWinStreak,
      totalKills: this.totalKills,
      playSeconds: this.playSeconds
    };
  }

  restore(data: Partial<RecordsSave> | undefined): void {
    this.reset();
    if (data) {
      this.highestLevel = Math.max(1, Math.floor(data.highestLevel ?? 1));
      this.highestReforgeRank = data.highestReforgeRank ?? 0;
      for (const [k, v] of Object.entries(data.bestBossSeconds ?? {})) {
        if (typeof v === 'number' && isFinite(v) && v >= 0) this.bestBossSeconds[Number(k)] = v;
      }
      this.longestWinStreak = data.longestWinStreak ?? 0;
      this.totalKills = data.totalKills ?? 0;
      this.storedPlaySeconds = data.playSeconds ?? 0;
    }
    this.changed$.next();
  }

  reset(): void {
    this.highestLevel = 1;
    this.highestReforgeRank = 0;
    this.bestBossSeconds = {};
    this.longestWinStreak = 0;
    this.totalKills = 0;
    this.storedPlaySeconds = 0;
    this.winStreak = 0;
    this.runBossSeconds = {};
    this.changed$.next();
  }
}
