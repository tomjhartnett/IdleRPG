import {Component} from '@angular/core';
import {PrestigeOption, PrestigePath, PrestigeService} from "../../services/prestige.service";

@Component({
  selector: 'app-prestige-page',
  templateUrl: './prestige-page.component.html',
  styleUrls: ['./prestige-page.component.css']
})
export class PrestigePageComponent {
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
    this.svc.spendXpOnPath(pathId);
  }

  choose(path: string, tier: number, opt: PrestigeOption) {
    this.svc.chooseOption(path, tier, opt.id);
  }

  deselectPath() {
    this.svc.deselectPath();
  }

  resetProgress() {
    this.svc.resetProgress();
  }
}
