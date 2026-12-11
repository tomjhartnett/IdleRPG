import { trackById, trackByIndex } from '../track-by';
import {Component, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck, OnDestroy, OnInit} from '@angular/core';
import {interval, Subscription} from 'rxjs';
import {PARAGON_STATS, ParagonStat, PrestigeOption, PrestigePath, PrestigeService} from "../../services/prestige.service";

@Component({
    selector: 'app-prestige-page',
    templateUrl: './prestige-page.component.html',
    styleUrls: ['./prestige-page.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class PrestigePageComponent implements OnInit, OnDestroy, DoCheck {
  readonly trackById = trackById;
  readonly trackByIndex = trackByIndex;
  readonly BASE_PRESTIGE_XP = 100;

  get paths(): PrestigePath[] {
    return this.svc.getPaths();
  }

  get current(): PrestigePath | undefined {
    return this.svc.getCurrentPath();
  }

  get totalPrestigeXP(): number {
    return this.svc.getTotalPrestigeXP();
  }

  get availableXP(): number {
    return this.svc.getAvailableXP();
  }

  constructor(private svc: PrestigeService, private cdr: ChangeDetectorRef) {}

  private lastSignature = '';
  private refreshSub?: Subscription;

  /**
   * PrestigeService has no change stream, so a 250 ms timer (and ngDoCheck) compares a signature of
   * everything the page shows and redraws when it moves.
   */
  ngOnInit(): void {
    this.refreshSub = interval(250).subscribe(() => this.refreshIfChanged(true));
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
  }

  ngDoCheck(): void {
    this.refreshIfChanged(false);
  }

  private refreshIfChanged(redrawNow: boolean): void {
    const paths = this.svc.getPaths() ?? [];
    const sig = [
      this.svc.getTotalPrestigeXP(),
      this.svc.getAvailableXP(),
      this.svc.getCurrentPath()?.id ?? '',
      this.svc.getSelectedOptions()?.length ?? 0,
      this.svc.paragonLevel, this.svc.paragonPoints, this.svc.paragonXp, this.svc.paragonXpToNext,
      this.svc.allTiersBought, this.svc.paragonUnlocked,
      paths.map(p => p.id + ':' + p.tierIndex + ':' + p.xpSpent + ':' + p.xpToNext + ':' + (p.selectedOptions ?? []).join(',')).join('|'),
    ].join('#');
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      if (redrawNow) this.cdr.detectChanges(); else this.cdr.markForCheck();
    }
  }

  get paragonUnlocked(): boolean { return this.svc.paragonUnlocked; }
  get paragonUnlockLevel(): number { return this.svc.paragonUnlockLevel; }

  /** Every option chosen so far, i.e. what the character currently gets from prestige. */
  get activeOptions(): PrestigeOption[] {
    return this.svc.getSelectedOptions();
  }

  /** XP handed back by a respec of the given path (75% of what was spent). */
  refundFor(path: PrestigePath): number {
    return this.svc.getRefundFor(path.id);
  }

  /** Cost of tier `tierIdx` (0-based) on a path, whether or not it is unlocked yet. */
  tierCost(tierIdx: number): number {
    return this.xpRequiredForTier(tierIdx);
  }

  /** Name of the option chosen for a tier, if any. */
  chosenName(path: PrestigePath, tierIdx: number): string | undefined {
    return path.tiers[tierIdx].find(o => o.id === path.selectedOptions[tierIdx])?.name;
  }

  /**
   * How much total Prestige XP is required to unlock a given tier?
   * Tier indices are 0,1,2 → returns 100, 200, 400 respectively.
   */
  xpRequiredForTier(tierIdx: number): number {
    return this.BASE_PRESTIGE_XP * Math.pow(2, tierIdx);
  }

  selectPath(id: string) {
    this.svc.selectPath(id);
  }

  unlockTier(pathId: string) {
    const before = this.paths.find(p => p.id === pathId)?.tierIndex ?? 0;
    this.svc.spendXpOnPath(pathId);
    // Prompt for the option: open the path whose tier was just unlocked.
    const after = this.paths.find(p => p.id === pathId);
    if (after && after.tierIndex > before && !after.selectedOptions[after.tierIndex - 1]) {
      this.svc.selectPath(pathId);
    }
  }

  // Prestige XP currently invested in paths (separate from the earned total).
  get spentXP(): number {
    return this.paths.reduce((s, p) => s + p.xpSpent, 0);
  }

  // Unlocked tiers across all paths that have no option chosen yet.
  get pendingChoices(): number {
    let n = 0;
    for (const p of this.paths) {
      for (let i = 0; i < p.tierIndex; i++) if (!p.selectedOptions[i]) n++;
    }
    return n;
  }

  // Setters mark the view: specs write these directly, and OnPush would not redraw otherwise.
  private _paragonOpen = false;
  private _confirmPathRespec = false;
  private _confirmParagonRespec = false;
  get paragonOpen(): boolean { return this._paragonOpen; }
  set paragonOpen(v: boolean) { this._paragonOpen = v; this.cdr.markForCheck(); }
  get confirmPathRespec(): boolean { return this._confirmPathRespec; }
  set confirmPathRespec(v: boolean) { this._confirmPathRespec = v; this.cdr.markForCheck(); }
  get confirmParagonRespec(): boolean { return this._confirmParagonRespec; }
  set confirmParagonRespec(v: boolean) { this._confirmParagonRespec = v; this.cdr.markForCheck(); }

  choose(path: string, tier: number, opt: PrestigeOption) {
    this.svc.chooseOption(path, tier, opt.id);
  }

  deselectPath() {
    this.confirmPathRespec = false;
    this.svc.deselectPath();
  }

  // Two-click confirm: the first click arms, the second respecs.
  resetProgress() {
    if (!this.confirmPathRespec) { this.confirmPathRespec = true; return; }
    this.confirmPathRespec = false;
    this.svc.resetProgress();
  }

  // ---- Paragon ----
  readonly paragonStats = PARAGON_STATS;

  get paragonLevel(): number { return this.svc.paragonLevel; }
  get paragonPoints(): number { return this.svc.paragonPoints; }
  get paragonXp(): number { return this.svc.paragonXp; }
  get paragonXpToNext(): number { return this.svc.paragonXpToNext; }
  get paragonRemaining(): number { return Math.max(0, this.paragonXpToNext - this.paragonXp); }
  get paragonPercent(): number { return Math.min(100, (this.paragonXp / this.paragonXpToNext) * 100); }
  get allTiersBought(): boolean { return this.svc.allTiersBought; }

  /** Current bonus from a stat's points, as text, e.g. "+1.5%". */
  paragonTotal(id: ParagonStat): string {
    const st = PARAGON_STATS.find(x => x.id === id);
    const pct = this.svc.getParagonStat(id) * (st?.perPoint ?? 0) * 100;
    return '+' + (Math.round(pct * 10) / 10) + '%';
  }

  paragonPointsIn(id: ParagonStat): number { return this.svc.getParagonStat(id); }
  spendParagon(id: ParagonStat) { this.svc.spendParagonPoint(id); }
  respecParagon() {
    if (!this.confirmParagonRespec) { this.confirmParagonRespec = true; return; }
    this.confirmParagonRespec = false;
    this.svc.respecParagon();
  }
  get canRespecParagon(): boolean { return this.svc.paragonPointsSpent() > 0; }
}
