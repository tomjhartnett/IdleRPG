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
  /** The title the player chose to show, or null. Always one of availableTitles(). */
  selectedTitle: string | null = null;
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
  availableTitles(): string[] { return Array.from(new Set(this.titles)); }
  /** Select an unlocked title, or null to show none. Returns false (and changes nothing) if locked. */
  setTitle(title: string | null): boolean {
    if (title !== null && !this.availableTitles().includes(title)) return false;
    this.selectedTitle = title;
    this.changed$.next();
    return true;
  }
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
    return { stats: { ...this.stats }, unlocked: { ...this.unlocked }, selectedTitle: this.selectedTitle };
  }

  restore(data: any | undefined): void {
    this.stats = { ...(data?.stats ?? {}) };
    this.unlocked = { ...(data?.unlocked ?? {}) };
    this.selectedTitle = typeof data?.selectedTitle === 'string' && this.availableTitles().includes(data.selectedTitle) ? data.selectedTitle : null;
    this.changed$.next();
  }

  reset(): void {
    this.stats = {};
    this.unlocked = {};
    this.selectedTitle = null;
    this.changed$.next();
  }
}
