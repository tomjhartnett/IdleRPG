import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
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
export function pickNextGoal(c: GoalContext): NextGoal | null {
  if (c.claimable) return { text: `Claim bounty${readyTiers(c.claimable) > 1 ? ` ×${readyTiers(c.claimable)}` : ''}: ${c.claimable.description}`, page: 'journal', icon: 'emoji_events' };
  const boss = nextBoss(c.level);
  if (boss.levelsAway <= 10) {
    return { text: `Boss in ${boss.levelsAway} level${boss.levelsAway === 1 ? '' : 's'}: ${boss.name}`, page: 'home', icon: 'whatshot' };
  }
  if (c.canReforge) return { text: 'Reforge available', page: 'smithing', icon: 'construction' };
  if (c.researchAffordable) return { text: 'Research upgrade affordable', page: 'research', icon: 'science' };
  if (c.nextUnlock) return { text: `Reach level ${c.nextUnlock.level} to unlock ${c.nextUnlock.name}`, page: 'home', icon: 'lock_open' };
  if (c.closestBounty) {
    return { text: `${c.closestBounty.description} (${tierProgress(c.closestBounty)}/${nextTierGoal(c.closestBounty)})`, page: 'journal', icon: 'flag' };
  }
  return null;
}

@Component({
  selector: 'app-next-goal',
  template: `
    <button *ngIf="goal" class="next-goal" (click)="navigate.emit(goal.page)" [title]="goal.text">
      <mat-icon>{{ goal.icon }}</mat-icon>
      <span class="goal-text">{{ goal.text }}</span>
    </button>`,
  styles: [`
    .next-goal { display: inline-flex; align-items: center; gap: var(--spacing-xs); max-width: 420px; min-width: 0; box-sizing: border-box; height: 32px;
      background: var(--bg-tertiary); color: var(--text-primary); border: 1px solid var(--border-color);
      border-radius: var(--border-radius-sm); padding: 2px var(--spacing-sm); cursor: pointer; font-size: 13px; line-height: 1.2; }
    .next-goal:hover { background: var(--bg-hover); }
    .next-goal mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .next-goal mat-icon { flex: 0 0 16px; }
    .goal-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`]
})
export class NextGoalComponent implements OnInit, OnDestroy {
  @Output() navigate = new EventEmitter<string>();
  goal: NextGoal | null = null;
  private unlocks: FeatureUnlocks | null = null;
  private subs = new Subscription();

  constructor(private bounty: BountyService, private player: PlayerManagementService, private features: FeatureUnlockService) {}

  ngOnInit(): void {
    this.subs.add(this.features.getUnlocks().subscribe(u => { this.unlocks = u; this.refresh(); }));
    this.subs.add(this.bounty.changed$.subscribe(() => this.refresh()));
    // level, gold and credits change without events here: cheap poll
    const t = setInterval(() => this.refresh(), 2000);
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
      level, claimable: this.bounty.claimable[0] ?? null, canReforge: this.safeCanReforge() && this.features.isUnlocked('smithing'),
      researchAffordable: researchAffordable && this.features.isUnlocked('research'), nextUnlock, closestBounty: closest,
    };
  }

  private safeCanReforge(): boolean {
    try { return this.player.canUpgradeWeapon; } catch { return false; }
  }

  refresh(): void { this.goal = pickNextGoal(this.context()); }
}
