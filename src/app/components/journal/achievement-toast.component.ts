import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { AchievementService } from '../../services/achievement.service';
import { GameEventsService } from '../../services/game-events.service';
import { Achievement } from '../../models/achievement.model';

@Component({
    selector: 'app-achievement-toast',
    template: `
    <div class="visually-hidden" role="status" aria-live="polite" aria-atomic="true" data-test="sr-announcer">{{ announcement }}</div>
    <div class="toast-stack">
      @for (a of toasts; track a) {
        <button type="button" class="toast" (click)="dismiss(a)" aria-label="Dismiss achievement notification">
          <div class="t-head">Achievement unlocked</div>
          <div class="t-name">{{ a.name }}</div>
          <div class="t-sub">Title: {{ a.title }}@if (a.reward.skillPoints) {
            <span> &middot; +{{ a.reward.skillPoints }} skill point</span>
          }</div>
        </button>
      }
    </div>`,
    styles: [`
    .toast-stack { pointer-events: none; position: fixed; bottom: 12px; left: 530px; width: 300px; max-width: calc(100vw - 24px); z-index: 10000; display: flex; flex-direction: column; gap: 4px; }
    @media (max-width: 1100px) { .toast-stack { left: auto; right: 12px; width: 260px; } }
    .toast { pointer-events: none; opacity: 0.94; background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%); border: 2px solid var(--legendary);
      border-radius: var(--border-radius); padding: 4px var(--spacing-md); width: 100%; box-sizing: border-box; cursor: pointer; text-align: left; font: inherit; color: var(--text-primary); }
    .t-head { color: var(--legendary); font-size: 11px; font-weight: 700; text-transform: uppercase; }
    .t-name { font-weight: 700; } .t-sub { font-size: 12px; color: var(--text-secondary); }`],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class AchievementToastComponent implements OnInit, OnDestroy {
  toasts: Achievement[] = [];
  // Screen reader text (Q-27 a): drops and level-ups only; per-hit text stays silent.
  announcement = '';
  private sub?: Subscription;
  private evSub?: Subscription;
  private timers = new Set<any>();
  constructor(private svc: AchievementService, private events: GameEventsService, private cdr: ChangeDetectorRef) {}
  ngOnInit(): void {
    this.evSub = this.events.events$.subscribe(e => {
      if (e.type === 'levelUp') this.announcement = 'Level up. You are now level ' + e.level + '.';
      else if (e.type === 'loot' && e.outcome !== 'discarded') this.announcement = 'Drop: ' + e.item.rarity + ' ' + e.item.name + ', ' + e.outcome + '.';
      else return;
      this.cdr.markForCheck();
    });
    this.sub = this.svc.unlockedNow$.subscribe(a => {
      this.announcement = 'Achievement unlocked: ' + a.name + '.';
      this.toasts.push(a);
      const t = setTimeout(() => { this.timers.delete(t); this.dismiss(a); }, 5000);
      this.timers.add(t);
      this.cdr.markForCheck();
    });
  }
  dismiss(a: Achievement): void { this.toasts = this.toasts.filter(x => x !== a); this.cdr.markForCheck(); }
  ngOnDestroy(): void { this.sub?.unsubscribe(); this.evSub?.unsubscribe(); this.timers.forEach(t => clearTimeout(t)); }
}
