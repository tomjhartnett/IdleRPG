import { Component, OnInit } from '@angular/core';
import { PlayerManagementService } from '../../services/player-management.service';

@Component({
  selector: 'app-research-bank',
  templateUrl: './research-bank.component.html',
  styleUrls: ['./research-bank.component.css']
})
export class ResearchBankComponent implements OnInit {

  constructor(public playerService: PlayerManagementService) { }

  ngOnInit(): void {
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

  purchaseUpgrade(upgradeKey: string): void {
    if (this.playerService.purchaseResearchUpgrade(upgradeKey)) {
      console.log(`✅ Purchased ${upgradeKey} upgrade!`);
    } else {
      console.log(`❌ Cannot afford ${upgradeKey} upgrade`);
    }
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
