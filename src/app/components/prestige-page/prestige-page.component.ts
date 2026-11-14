import { trackById, trackByIndex } from '../track-by';
import {Component, ChangeDetectionStrategy} from '@angular/core';
import {PARAGON_STATS, ParagonStat, PrestigeOption, PrestigePath, PrestigeService} from "../../services/prestige.service";

@Component({
    selector: 'app-prestige-page',
    templateUrl: './prestige-page.component.html',
    styleUrls: ['./prestige-page.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class PrestigePageComponent {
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

  constructor(private svc: PrestigeService) {}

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

  paragonOpen = false;
  confirmPathRespec = false;
  confirmParagonRespec = false;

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
