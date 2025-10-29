import {Component, OnInit} from '@angular/core';
import {PrestigeOption, PrestigePath, PrestigeService} from "../../services/prestige.service";
import {PlayerManagementService} from "../../services/player-management.service";

@Component({
  selector: 'app-prestige-page',
  templateUrl: './prestige-page.component.html',
  styleUrls: ['./prestige-page.component.css']
})
export class PrestigePageComponent implements OnInit {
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

  constructor(
    private svc: PrestigeService,
    private playerService: PlayerManagementService
  ) {}

  ngOnInit() {
    // Apply initial prestige bonuses
    this.updatePrestigeBonuses();
  }

  /**
   * Update player prestige bonuses
   */
  private updatePrestigeBonuses(): void {
    const bonuses = this.svc.calculatePrestigeBonuses();
    this.playerService.applyPrestigeBonuses(bonuses);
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
    const success = this.svc.spendXpOnPath(pathId);
    if (success) {
      // Update bonuses after unlocking tier
      this.updatePrestigeBonuses();
    }
  }

  choose(path: string, tier: number, opt: PrestigeOption) {
    this.svc.chooseOption(path, tier, opt.id);
    // Update bonuses after choosing option
    this.updatePrestigeBonuses();
  }

  deselectPath() {
    this.svc.deselectPath();
  }

  resetProgress() {
    this.svc.resetProgress();
    // Update bonuses after reset
    this.updatePrestigeBonuses();
  }
}
