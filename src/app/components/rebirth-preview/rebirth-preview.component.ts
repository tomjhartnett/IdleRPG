import { trackByIndex } from '../track-by';
import { Component, HostListener, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { PlayerManagementService } from '../../services/player-management.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { RunHistoryService, RecoveryComparison } from '../../services/run-history.service';
import { RebirthPreview, formatDuration } from '../../models/rebirth-preview.model';

/**
 * Reforge and Rebirth: confirmation preview, and the recovery result afterwards.
 *
 * The rebirth loop's central problem was that it was illegible - the old flow was a button
 * labelled "Upgrade Weapon?" behind a text-only confirm(), and nothing afterwards told the
 * player whether the reset had actually made them faster.
 *
 * This component covers both halves:
 *  - before: what the weapon becomes, the projected starting DPS, what is kept, what is
 *    lost, and roughly how long recovery should take
 *  - after: "you reached your previous record N% faster"
 *
 * The result panel subscribes to RunHistoryService rather than being triggered by the
 * button, so it also appears after automatic rebirths in Auto mode.
 */
@Component({
    selector: 'app-rebirth-preview',
    templateUrl: './rebirth-preview.component.html',
    styleUrls: ['./rebirth-preview.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class RebirthPreviewComponent implements OnInit, OnDestroy {
  readonly trackByIndex = trackByIndex;
  private destroy$ = new Subject<void>();

  preview: RebirthPreview | null = null;
  recovery: RecoveryComparison | null = null;
  private wasPaused = false;
  /** One-line summary of the last reforge, shown with the record banner (JRN-5). */
  lastReforge: { tier: string; startingLevel: number } | null = null;

  constructor(
    private playerService: PlayerManagementService,
    private combatService: CombatManagerService,
    public runHistory: RunHistoryService
  ) {}

  ngOnInit(): void {
    this.runHistory.getRecoveryComparison()
      .pipe(takeUntil(this.destroy$))
      .subscribe(recovery => this.recovery = recovery);
  }

  ngOnDestroy(): void {
    if (this.preview) this.resumeCombat();
    this.destroy$.next();
    this.destroy$.complete();
  }

  get isOpen(): boolean {
    return this.preview !== null;
  }

  /** True when the main-hand weapon is at its star cap (a higher-level weapon is needed). */
  get reforgeCapped(): boolean {
    return !!this.playerService.reforgeCapped;
  }

  /** True when the weapon's stars exceed the cap for its level (stars are kept). */
  get weaponAboveCap(): boolean {
    const svc: any = this.playerService;
    const w: any = (svc.playerSet ?? svc.inventorySet)?.slots?.get('Main Hand');
    return !!w && (w.reforgeRank ?? 0) > this.reforgeRankCap;
  }

  get reforgeRankCap(): number {
    return this.playerService.reforgeRankCap ?? 0;
  }

  get canRebirth(): boolean {
    return this.playerService.canUpgradeWeapon;
  }

  /**
   * Build the preview and show the panel.
   *
   * Anchors to the *previous run's* peak rather than the all-time best, matching what
   * the recovery banner measures afterwards. Anchoring to an all-time best that the
   * current loop can no longer reach would promise a recovery that never arrives.
   */
  open(): void {
    const previousRun = this.runHistory.previousRun;
    this.preview = this.playerService.buildRebirthPreview(
      previousRun ? previousRun.peakLevel : this.runHistory.currentPeak,
      previousRun ? previousRun.durationSeconds : null
    );
    // Pause combat while open so the quoted start state cannot change (Q-10).
    if (!this.wasPaused) this.wasPaused = this.combatService.isPaused;
    this.combatService.isPaused = true;
    // Focus: remember the opener, put focus on the safe "Not yet" button once rendered (AUD-J1).
    this.opener = typeof document !== 'undefined' ? document.activeElement as HTMLElement | null : null;
    setTimeout(() => (document.querySelector('.rebirth-panel .btn-cancel') as HTMLElement | null)?.focus());
  }

  private opener: HTMLElement | null = null;

  private restoreFocus(): void {
    const el = this.opener;
    this.opener = null;
    if (el && el.isConnected) el.focus();
  }

  /** Keep Tab and Shift+Tab inside the open dialog. */
  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if (e.key !== 'Tab' || !this.preview) return;
    const panel = document.querySelector('.rebirth-panel');
    if (!panel) return;
    const items = Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, select, [tabindex]:not([tabindex="-1"])'));
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0], last = items[items.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (!active || !panel.contains(active)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  }

  private resumeCombat(): void {
    this.combatService.isPaused = this.wasPaused;
    this.wasPaused = false;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.preview) this.cancel();
  }

  cancel(): void {
    if (this.preview) this.resumeCombat();
    this.preview = null;
    this.restoreFocus();
  }

  confirm(): void {
    // Guard as well as disabling the button: the panel can be open while a fight
    // finishes and changes eligibility underneath it.
    if (!this.preview?.unlocked || !this.playerService.canUpgradeWeapon) return;

    this.resumeCombat();
    this.lastReforge = { tier: this.preview.nextWeaponTier, startingLevel: this.preview.projectedStartingLevel };
    this.preview = null;
    this.restoreFocus();
    this.combatService.performRebirth();
  }

  dismissRecovery(): void {
    this.lastReforge = null;
    this.runHistory.dismissRecoveryComparison();
  }

  // True only when this run has really reached the old peak (JRN-5): never claim a record the screen contradicts.
  get recordReached(): boolean {
    return !!this.recovery && this.runHistory.currentPeak >= this.recovery.previousPeak;
  }

  get dpsDelta(): number {
    if (!this.preview) return 0;
    return this.preview.projectedStartingDps - this.preview.currentStartingDps;
  }

  get dpsDeltaPercent(): number {
    if (!this.preview || this.preview.currentStartingDps <= 0) return 0;
    return Math.round((this.dpsDelta / this.preview.currentStartingDps) * 100);
  }

  duration(seconds: number | null): string {
    return formatDuration(seconds);
  }
}
