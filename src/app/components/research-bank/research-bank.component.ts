import { AudioService } from '../../services/audio.service';
import { Component, Optional, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck } from '@angular/core';
import { PlayerManagementService } from '../../services/player-management.service';

@Component({
    selector: 'app-research-bank',
    templateUrl: './research-bank.component.html',
    styleUrls: ['./research-bank.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class ResearchBankComponent implements DoCheck {

  constructor(public playerService: PlayerManagementService, @Optional() private audio?: AudioService, private cdr?: ChangeDetectorRef) { }

  // OnPush: the service state is plain fields with no stream, so a cheap signature of what the template shows
  // (credits + upgrade levels) is compared every check and the view is marked only when it changed.
  private lastSig = '';
  ngDoCheck(): void {
    const u = this.upgrades || {};
    const sig = this.researchCredits + '|' + Object.keys(u).map(k => k + ':' + u[k]).join(',');
    if (sig !== this.lastSig) {
      this.lastSig = sig;
      this.cdr?.markForCheck();
    }
  }


  get researchCredits(): number {
    return this.playerService.researchCredits;
  }

  get upgrades() {
    return this.playerService.researchUpgrades;
  }

  getCost(upgradeKey: string): number {
    return this.playerService.getResearchUpgradeCost(upgradeKey);
  }

  canAfford(upgradeKey: string): boolean {
    return !this.playerService.isResearchMaxed(upgradeKey) && this.researchCredits >= this.getCost(upgradeKey);
  }

  // Feedback line for the last purchase attempt (Q-13: toast-level feedback for buys).
  feedback = '';
  feedbackOk = true;
  private feedbackTimer?: ReturnType<typeof setTimeout>;

  readonly upgradeNames: Record<string, string> = {
    combatMastery: 'Combat Mastery',
    defensiveTraining: 'Defensive Training',
    treasureHunter: 'Treasure Hunter',
    quickLearner: 'Quick Learner'
  };

  purchaseUpgrade(upgradeKey: string): void {
    const name = this.upgradeNames[upgradeKey] || upgradeKey;
    if (this.playerService.purchaseResearchUpgrade(upgradeKey)) {
      this.audio?.cue('purchase');
      this.setFeedback(`${name} is now level ${this.getUpgradeLevel(upgradeKey)} (+${this.getUpgradeBonus(upgradeKey)}%).`, true);
    } else {
      this.setFeedback(`Not enough research credits for ${name}.`, false);
    }
  }

  private setFeedback(text: string, ok: boolean): void {
    this.feedback = text;
    this.feedbackOk = ok;
    this.cdr?.markForCheck();
    if (this.feedbackTimer) clearTimeout(this.feedbackTimer);
    this.feedbackTimer = setTimeout(() => { this.feedback = ''; this.cdr?.markForCheck(); }, 4000);
  }

  // Bonus percent at the next level, or the current one when maxed.
  getNextBonus(upgradeKey: string): number {
    const step = upgradeKey === 'combatMastery' || upgradeKey === 'defensiveTraining' ? 5 : 10;
    return this.getUpgradeLevel(upgradeKey) >= 10 ? this.getUpgradeBonus(upgradeKey) : this.getUpgradeBonus(upgradeKey) + step;
  }

  // Why the Upgrade button is disabled, or empty when it is not.
  disabledReason(upgradeKey: string): string {
    if (this.getUpgradeLevel(upgradeKey) >= 10) return 'Max level reached';
    if (this.researchCredits < this.getCost(upgradeKey)) {
      return `Need ${this.getCost(upgradeKey) - this.researchCredits} more research credits`;
    }
    return '';
  }

  getUpgradeLevel(upgradeKey: string): number {
    return this.upgrades[upgradeKey] || 0;
  }

  getUpgradeBonus(upgradeKey: string): number {
    const level = this.getUpgradeLevel(upgradeKey);
    switch (upgradeKey) {
      case 'combatMastery':
      case 'defensiveTraining':
        return level * 5; // +5% per level
      case 'treasureHunter':
      case 'quickLearner':
        return level * 10; // +10% per level
      default:
        return 0;
    }
  }

}
