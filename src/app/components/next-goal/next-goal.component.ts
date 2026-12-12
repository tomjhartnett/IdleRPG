import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { Subscription } from 'rxjs';
import { BountyService } from '../../services/bounty.service';
import { PlayerManagementService } from '../../services/player-management.service';
import { FeatureUnlockService, FeatureUnlocks } from '../../services/feature-unlock.service';
import { Bounty, nextBoss, nextTierGoal, readyTiers, tierProgress } from '../../models/bounty.model';

export interface NextGoal { text: string; page: string; icon: string; }

export interface GoalContext {
  level: number;
  claimable: Bounty | null;
  canReforge: boolean;
  researchAffordable: boolean;
  nextUnlock: { name: string; level: number } | null;
  closestBounty: Bounty | null;
}

/** Pure priority picker: claimable bounty, boss gate, reforge, research, feature unlock, closest bounty. */
export function eligibleGoals(c: GoalContext): NextGoal[] {
  const out: NextGoal[] = [];
  if (c.claimable) {
    const n = readyTiers(c.claimable);
    out.push({ text: `Claim bounty${n > 1 ? ` (${n} ready)` : ''}: ${c.claimable.description}`, page: 'journal', icon: 'emoji_events' });
  }
  const boss = nextBoss(c.level);
  if (boss.levelsAway <= 10) {
    out.push({ text: `Boss in ${boss.levelsAway} level${boss.levelsAway === 1 ? '' : 's'}: ${boss.name}`, page: 'home', icon: 'whatshot' });
  }
  if (c.canReforge) out.push({ text: 'Reforge available', page: 'smithing', icon: 'construction' });
  if (c.researchAffordable) out.push({ text: 'Research upgrade affordable', page: 'research', icon: 'science' });
  if (c.nextUnlock) out.push({ text: `Reach level ${c.nextUnlock.level} to unlock ${c.nextUnlock.name}`, page: 'home', icon: 'lock_open' });
  if (c.closestBounty) {
    out.push({ text: `${c.closestBounty.description} (${tierProgress(c.closestBounty)}/${nextTierGoal(c.closestBounty)})`, page: 'journal', icon: 'flag' });
  }
  return out;
}

// rotation 0 gives the top priority; higher values cycle through eligible goals.
// The closest-bounty fallback only shows when nothing else is eligible.
export function pickNextGoal(c: GoalContext, rotation = 0): NextGoal | null {
  const all = eligibleGoals(c);
  if (!all.length) return null;
  const list = all.length > 1 ? all.filter(g => g.icon !== 'flag') : all;
  return list[((rotation % list.length) + list.length) % list.length];
}

@Component({
    selector: 'app-next-goal',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    @if (goal) {
      <button class="next-goal" (click)="navigate.emit(goal.page)" [title]="goal.text">
        <mat-icon>{{ goal.icon }}</mat-icon>
        <span class="goal-text" [title]="goal.text">{{ goal.text }}</span>
      </button>
    }`,
    styles: [`
    .next-goal { display: inline-flex; align-items: center; gap: var(--spacing-xs); max-width: min(760px, 100%); min-width: 0; box-sizing: border-box; min-height: 32px;
      background: var(--bg-tertiary); color: var(--text-primary); border: 1px solid var(--border-color);
      border-radius: var(--border-radius-sm); padding: 2px var(--spacing-sm); cursor: pointer; font-size: 12px; line-height: 1.15; }
    .next-goal:hover { background: var(--bg-hover); }
    .next-goal mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .next-goal mat-icon { flex: 0 0 16px; }
    .goal-text { min-width: 0; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; white-space: normal; text-align: left; }
    :host-context(.goal-slot) .next-goal { width: 100%; height: 36px; max-width: 100%; }
    :host-context(.goal-slot) .goal-text { -webkit-line-clamp: 2; text-overflow: ellipsis; }`],
    standalone: false
})
export class NextGoalComponent implements OnInit, OnDestroy {
  @Output() navigate = new EventEmitter<string>();
  goal: NextGoal | null = null;
  private unlocks: FeatureUnlocks | null = null;
  private subs = new Subscription();
  private rotation = 0;
  private tick = 0;

  constructor(private bounty: BountyService, private player: PlayerManagementService, private features: FeatureUnlockService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.subs.add(this.features.getUnlocks().subscribe(u => { this.unlocks = u; this.refresh(); }));
    this.subs.add(this.bounty.changed$.subscribe(() => this.refresh()));
    // level, gold and credits change without events here: cheap poll
    const t = setInterval(() => {
      // rotate the shown goal every ~8 s so lower-priority hints get a turn
      if (++this.tick % 4 === 0) this.rotation++;
      this.refresh();
    }, 2000);
    this.subs.add(() => clearInterval(t));
  }

  ngOnDestroy(): void { this.subs.unsubscribe(); }

  context(): GoalContext {
    const level = this.player.player?.level ?? 1;
    const svc: any = this.player;
    let researchAffordable = false;
    if (typeof svc.getResearchUpgradeCost === 'function' && svc.researchUpgrades) {
      const costs = Object.keys(svc.researchUpgrades).map(k => svc.getResearchUpgradeCost(k)).filter((c: number) => c > 0);
      researchAffordable = costs.length > 0 && (svc.researchCredits ?? 0) >= Math.min(...costs);
    }
    let nextUnlock: GoalContext['nextUnlock'] = null;
    if (this.unlocks) {
      for (const k of Object.keys(this.unlocks) as (keyof FeatureUnlocks)[]) {
        if (this.unlocks[k]) continue;
        const info = this.features.getFeatureInfo(k);
        if (info && (!nextUnlock || info.level < nextUnlock.level)) nextUnlock = { name: info.name, level: info.level };
      }
    }
    const open = this.bounty.all.filter(b => readyTiers(b) < 1);
    const closest = open.sort((a, b) => tierProgress(b) / nextTierGoal(b) - tierProgress(a) / nextTierGoal(a))[0] ?? null;
    return {
      level, claimable: this.bounty.claimable[0] ?? null, canReforge: this.player.canUpgradeWeapon && this.features.isUnlocked('smithing'),
      researchAffordable: researchAffordable && this.features.isUnlocked('research'), nextUnlock, closestBounty: closest,
    };
  }

  refresh(): void { this.goal = pickNextGoal(this.context(), this.rotation); this.cdr.markForCheck(); }
}
