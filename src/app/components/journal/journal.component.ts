import { trackByValue, trackByIndex } from '../track-by';
import { Component, OnDestroy, OnInit, Optional, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { AudioService } from '../../services/audio.service';
import { Subscription, interval } from 'rxjs';
import { BountyService } from '../../services/bounty.service';
import { AchievementService } from '../../services/achievement.service';
import { Achievement } from '../../models/achievement.model';
import { compactNumber } from '../../pipes/compact-number.pipe';
import { RecordsService } from "../../services/records.service";
import { Bounty, MAX_TIERS, nextTierGoal, readyTiers, rewardFor, tierProgress } from '../../models/bounty.model';

@Component({
    selector: 'app-journal',
    templateUrl: './journal.component.html',
    styleUrls: ['./journal.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class JournalComponent implements OnInit, OnDestroy {
  readonly trackByValue = trackByValue;
  readonly trackByIndex = trackByIndex;
  // View fields are getter/setter pairs that markForCheck: handlers and specs write them directly, and OnPush would not redraw otherwise.
  private _tab: 'bounties' | 'achievements' | 'records' = 'bounties';
  private _countdown = '';
  private _achFilter: 'all' | 'locked' | 'unlocked' = 'all';
  private _feedback = '';
  get tab(): 'bounties' | 'achievements' | 'records' { return this._tab; }
  set tab(v: 'bounties' | 'achievements' | 'records') { this._tab = v; this.cdr.markForCheck(); }
  get countdown(): string { return this._countdown; }
  set countdown(v: string) { this._countdown = v; this.cdr.markForCheck(); }
  readonly maxTiers = MAX_TIERS;
  // Achievement list filter.
  get achFilter(): 'all' | 'locked' | 'unlocked' { return this._achFilter; }
  set achFilter(v: 'all' | 'locked' | 'unlocked') { this._achFilter = v; this.cdr.markForCheck(); }
  // Last claim or reroll result, shown under the tabs for a few seconds.
  get feedback(): string { return this._feedback; }
  set feedback(v: string) { this._feedback = v; this.cdr.markForCheck(); }
  private feedbackTimer: ReturnType<typeof setTimeout> | null = null;
  private subs = new Subscription();

  constructor(public bounties: BountyService, public achievements: AchievementService, public records: RecordsService, private cdr: ChangeDetectorRef, @Optional() private audio?: AudioService) {}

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
    this.subs.add(interval(1000).subscribe(() => { this.tick(); this.cdr.markForCheck(); }));
    // Unlocks, bounty progress and records each have a change stream. The 1 s tick above also marks,
    // as a backstop for progress that moves without emitting. Mocks may omit a stream, hence `?.`.
    for (const s of [this.achievements.changed$, this.bounties.changed$, this.records.changed$]) {
      if (s) this.subs.add(s.subscribe(() => this.cdr.markForCheck()));
    }
  }
  ngOnDestroy(): void {
    this.subs.unsubscribe();
    if (this.feedbackTimer) clearTimeout(this.feedbackTimer);
  }

  private say(msg: string): void {
    this.feedback = msg;
    if (this.feedbackTimer) clearTimeout(this.feedbackTimer);
    this.feedbackTimer = setTimeout(() => { this.feedback = ''; this.feedbackTimer = null; }, 5000);
  }
  private rewardText(r: { gold?: number; credits?: number; relicExp?: number; setTokens?: number }): string {
    const parts: string[] = [];
    if (r.gold) parts.push('+' + compactNumber(r.gold, 1, true) + ' gold');
    if (r.credits) parts.push('+' + compactNumber(r.credits, 1, true) + ' research');
    if (r.relicExp) parts.push('+' + compactNumber(r.relicExp, 1, true) + ' relic XP');
    if (r.setTokens) parts.push('+' + r.setTokens + ' set token' + (r.setTokens > 1 ? 's' : ''));
    return parts.join(', ');
  }
  claim(b: Bounty): void {
    const tiers = readyTiers(b);
    const r = rewardFor(b, Math.max(1, tiers));
    if (!this.bounties.claim(b.id)) return;
    this.audio?.cue('bounty');
    this.say('Claimed ' + tiers + (tiers > 1 ? ' tiers' : ' tier') + ': ' + this.rewardText(r));
  }
  // Claim every ready bounty at once.
  claimAll(): void {
    let gold = 0, credits = 0, relicExp = 0, setTokens = 0, n = 0;
    for (const b of this.bounties.all.filter(x => readyTiers(x) >= 1)) {
      const r = rewardFor(b, readyTiers(b));
      if (this.bounties.claim(b.id)) { n++; gold += r.gold ?? 0; credits += r.credits ?? 0; relicExp += r.relicExp ?? 0; setTokens += r.setTokens ?? 0; }
    }
    if (n) this.audio?.cue('bounty');
    if (n) this.say('Claimed ' + n + ' bount' + (n > 1 ? 'ies' : 'y') + ': ' + this.rewardText({ gold, credits, relicExp, setTokens }));
  }
  reroll(b: Bounty): void {
    if (this.bounties.reroll(b.id)) this.say('Bounty rerolled. That was your free reroll for this bounty slot today.');
  }
  // True when this bounty can't be rerolled only because the daily reroll is spent.
  rerollUsed(b: Bounty): boolean { return !this.done(b) && !this.bounties.canReroll(b.id); }
  get readyCount(): number { return this.bounties.all.filter(b => readyTiers(b) >= 1).length; }

  get filteredAchievements(): Achievement[] {
    const list = this.achievements.achievements;
    if (this.achFilter === 'locked') return list.filter(a => !this.achievements.isUnlocked(a));
    if (this.achFilter === 'unlocked') return list.filter(a => this.achievements.isUnlocked(a));
    return list;
  }
  // Reward line for an achievement card.
  achReward(a: Achievement): string {
    const r = a.reward;
    const parts: string[] = [];
    if (r.skillPoints) parts.push(r.skillPoints + ' skill point' + (r.skillPoints > 1 ? 's' : ''));
    if (r.gold) parts.push(compactNumber(r.gold, 1, true) + ' gold');
    if (r.credits) parts.push(compactNumber(r.credits, 1, true) + ' research');
    return parts.join(', ');
  }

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
