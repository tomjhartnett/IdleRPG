import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, interval } from 'rxjs';
import { BountyService } from '../../services/bounty.service';
import { AchievementService } from '../../services/achievement.service';
import { Achievement } from '../../models/achievement.model';
import { RecordsService } from "../../services/records.service";
import { Bounty, nextTierGoal, readyTiers, rewardFor, tierProgress } from '../../models/bounty.model';

@Component({
  selector: 'app-journal',
  templateUrl: './journal.component.html',
  styleUrls: ['./journal.component.css']
})
export class JournalComponent implements OnInit, OnDestroy {
  tab: 'bounties' | 'achievements' | 'records' = 'bounties';
  countdown = '';
  private subs = new Subscription();

  constructor(public bounties: BountyService, public achievements: AchievementService, public records: RecordsService) {}

  /** Fastest boss clears, by level ascending. */
  get bossTimes(): { level: number; seconds: number }[] {
    return Object.entries(this.records.bestBossSeconds)
      .map(([l, s]) => ({ level: Number(l), seconds: s }))
      .sort((a, b) => a.level - b.level);
  }
  /** Seconds as 1h 02m 03s style text. */
  fmtTime(sec: number): string {
    const s = Math.max(0, Math.round(sec));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(r).padStart(2, '0')}s`;
    return m > 0 ? `${m}m ${String(r).padStart(2, '0')}s` : `${r}s`;
  }
  get titles(): string[] { return this.achievements.availableTitles(); }
  pickTitle(t: string | null): void { this.achievements.setTitle(t); }

  ngOnInit(): void {
    this.tick();
    this.subs.add(interval(1000).subscribe(() => this.tick()));
  }
  ngOnDestroy(): void { this.subs.unsubscribe(); }

  private tick(): void {
    this.bounties.fill(); // rolls the daily when the date changes
    const s = Math.floor(this.bounties.msUntilRefresh() / 1000);
    const p = (n: number) => String(n).padStart(2, '0');
    this.countdown = `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  }

  /** Progress toward the next tier (count bounties wrap; level bounties climb). */
  cur(b: Bounty): number { return tierProgress(b); }
  goal(b: Bounty): number { return nextTierGoal(b); }
  pct(b: Bounty): number { return Math.min(100, Math.round(100 * tierProgress(b) / Math.max(1, nextTierGoal(b)))); }
  /** Tiers completed and not yet claimed. */
  ready(b: Bounty): number { return readyTiers(b); }
  /** Total reward for every ready tier (at least one tier, so the preview is never empty). */
  rew(b: Bounty) { return rewardFor(b, Math.max(1, readyTiers(b))); }
  done(b: Bounty): boolean { return readyTiers(b) >= 1; }
  achPct(a: Achievement): number { return Math.round(100 * this.achievements.progress(a) / a.target); }
  trackById(_: number, x: { id: string }): string { return x.id; }
}
