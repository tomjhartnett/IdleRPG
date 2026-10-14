import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, interval } from 'rxjs';
import { BountyService } from '../../services/bounty.service';
import { AchievementService } from '../../services/achievement.service';
import { Achievement } from '../../models/achievement.model';
import { Bounty } from '../../models/bounty.model';

@Component({
  selector: 'app-journal',
  templateUrl: './journal.component.html',
  styleUrls: ['./journal.component.css']
})
export class JournalComponent implements OnInit, OnDestroy {
  tab: 'bounties' | 'achievements' = 'bounties';
  countdown = '';
  private subs = new Subscription();

  constructor(public bounties: BountyService, public achievements: AchievementService) {}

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

  pct(b: Bounty): number { return Math.min(100, Math.round(100 * b.progress / b.target)); }
  done(b: Bounty): boolean { return b.progress >= b.target; }
  achPct(a: Achievement): number { return Math.round(100 * this.achievements.progress(a) / a.target); }
  trackById(_: number, x: { id: string }): string { return x.id; }
}
