import { Injectable } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';
import { GameEventsService } from './game-events.service';
import { PlayerManagementService } from './player-management.service';
import { ACHIEVEMENTS, Achievement, AchievementStats, applyEventToStats } from '../models/achievement.model';

@Injectable({ providedIn: 'root' })
export class AchievementService {
  readonly achievements = ACHIEVEMENTS;
  stats: AchievementStats = {};
  unlocked: Record<string, boolean> = {};
  /** Emits once per unlock; the toast component listens. */
  readonly unlockedNow$ = new Subject<Achievement>();
  readonly changed$ = new BehaviorSubject<void>(undefined);

  constructor(events: GameEventsService, private player: PlayerManagementService) {
    events.events$.subscribe(e => {
      applyEventToStats(this.stats, e);
      this.check();
    });
  }

  get unlockedCount(): number { return Object.keys(this.unlocked).length; }
  get titles(): string[] { return this.achievements.filter(a => this.unlocked[a.id]).map(a => a.title); }
  isUnlocked(a: Achievement): boolean { return !!this.unlocked[a.id]; }
  progress(a: Achievement): number { return Math.min(a.target, this.stats[a.stat] ?? 0); }

  private check(): void {
    for (const a of this.achievements) {
      if (this.unlocked[a.id] || (this.stats[a.stat] ?? 0) < a.target) continue;
      this.unlocked[a.id] = true; // before paying: one-time reward
      for (let i = 0; i < a.reward.skillPoints; i++) this.player.addSkillPoint();
      if (a.reward.gold) this.player.addGold(a.reward.gold);
      if (a.reward.credits) this.player.awardResearchCredits(a.reward.credits);
      this.unlockedNow$.next(a);
    }
    this.changed$.next();
  }

  serialize(): object {
    return { stats: { ...this.stats }, unlocked: { ...this.unlocked } };
  }

  restore(data: any | undefined): void {
    this.stats = { ...(data?.stats ?? {}) };
    this.unlocked = { ...(data?.unlocked ?? {}) };
    this.changed$.next();
  }

  reset(): void {
    this.stats = {};
    this.unlocked = {};
    this.changed$.next();
  }
}
