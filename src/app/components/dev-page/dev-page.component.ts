import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CombatManagerService } from '../../services/combat-manager.service';
import { PlayerManagementService } from '../../services/player-management.service';
import { ItemGeneratorService } from '../../services/item-generator.service';
import { RelicManagerService } from '../../services/relic-manager.service';
import { Player } from '../../models/entity.model';
import { Item } from '../../models/item.model';
import { InventorySet } from '../../models/inventory-set.model';

export interface TestConfig {
  targetLevel: number;
  testWarrior: boolean;
  testRogue: boolean;
  testMage: boolean;
  headlessMode: boolean;
  rngSeed: number;
}

export interface ClassTestResult {
  className: string;
  timeElapsed: number;
  targetLevel: number;
  finalLevel: number;
  totalKills: number;
  killRate: number;
  averageDPS: number;
  deathCount: number;
  finalStats: {
    strength: number;
    agility: number;
    intellect: number;
    stamina: number;
    spirit: number;
  };
  gearDistribution: Record<string, number>;
  skillPoints: number;
  relicLevels: number[];
}

@Component({
  selector: 'app-dev-page',
  templateUrl: './dev-page.component.html',
  styleUrls: ['./dev-page.component.css']
})
export class DevPageComponent implements OnInit {
  config: TestConfig = {
    targetLevel: 200,
    testWarrior: true,
    testRogue: true,
    testMage: true,
    headlessMode: true,
    rngSeed: Date.now()
  };

  isRunning = false;
  isPaused = false;
  currentProgress: Map<string, number> = new Map();
  results: ClassTestResult[] = [];
  startTime: number = 0;

  constructor(
    private router: Router,
    private combatService: CombatManagerService,
    private playerService: PlayerManagementService,
    private itemGenerator: ItemGeneratorService,
    private relicService: RelicManagerService
  ) {}

  ngOnInit(): void {
  }

  returnToMenu(): void {
    this.router.navigate(['/menu']);
  }

  randomizeSeed(): void {
    this.config.rngSeed = Date.now();
  }

  async runTests(): Promise<void> {
    if (this.isRunning) return;

    this.isRunning = true;
    this.isPaused = false;
    this.results = [];
    this.currentProgress.clear();
    this.startTime = Date.now();

    const classesToTest: string[] = [];
    if (this.config.testWarrior) classesToTest.push('warrior');
    if (this.config.testRogue) classesToTest.push('rogue');
    if (this.config.testMage) classesToTest.push('mage');

    // Run each class test sequentially
    for (const className of classesToTest) {
      if (this.isPaused) break;

      this.currentProgress.set(className, 0);
      await this.runClassTest(className);
    }

    this.isRunning = false;
  }

  private async runClassTest(className: string): Promise<void> {
    const startTime = Date.now();

    // Create a fresh player for this test
    const testPlayer = this.createTestPlayer(className);

    // Backup current game state
    const originalPlayer = this.playerService.player;
    const originalPaused = this.combatService.isPaused;
    const originalOnKillCallback = this.combatService.onKillCallback;

    // Set test player as active
    this.playerService.player = testPlayer;

    // Disable the kill callback to prevent auto-saves
    this.combatService.onKillCallback = undefined;

    // Enable fast mode for simulation
    const originalAutoMode = this.combatService.is_testing_mode;
    const originalFastMode = this.combatService.is_slow_test_mode;
    this.combatService.is_testing_mode = true;
    this.combatService.is_slow_test_mode = false;
    this.combatService.isPaused = false;

    const gearCounts: Record<string, number> = {
      'Common': 0,
      'Uncommon': 0,
      'Rare': 0,
      'Epic': 0,
      'Legendary': 0,
      'Mythic': 0
    };

    // Track initial state
    const startingKills = this.combatService.totalKills;
    let lastKillCount = startingKills;
    let deathCount = 0;
    let lastCombatEnded = false;

    // Start the first combat
    this.combatService.generateMonster();

    // Wait until target level is reached
    while (testPlayer.level < this.config.targetLevel && !this.isPaused) {
      // Wait a bit for combat to progress
      await this.delay(50);

      // Verify player reference hasn't changed
      if (this.playerService.player !== testPlayer) {
        this.playerService.player = testPlayer;
      }

      // Update progress
      this.currentProgress.set(className, testPlayer.level);

      // If combat ended and player won, start next combat
      if (this.combatService.combatEnded && !lastCombatEnded && testPlayer.currentHp > 0) {
        // Track new loot
        const currentKills = this.combatService.totalKills;
        if (currentKills > lastKillCount && this.combatService._rewardItem) {
          gearCounts[this.combatService._rewardItem.rarity]++;
          lastKillCount = currentKills;
        }

        // Make sure our test player is still active
        this.playerService.player = testPlayer;

        // Start next combat
        this.combatService.generateMonster();
      }

      lastCombatEnded = this.combatService.combatEnded;

      // Check if player died
      if (testPlayer.currentHp <= 0) {
        deathCount++;
        // Combat service will auto-restart in test mode
      }
    }

    const timeElapsed = (Date.now() - startTime) / 1000;
    const totalKills = this.combatService.totalKills - startingKills;

    // Get relic levels
    const relicLevels = this.relicService.getRelicsSync().map(r => r.level);

    // Create result
    const result: ClassTestResult = {
      className: className,
      timeElapsed: timeElapsed,
      targetLevel: this.config.targetLevel,
      finalLevel: testPlayer.level,
      totalKills: totalKills,
      killRate: totalKills / timeElapsed,
      averageDPS: 0,
      deathCount: deathCount,
      finalStats: {
        strength: testPlayer.strength,
        agility: testPlayer.agility,
        intellect: testPlayer.intellect,
        stamina: testPlayer.stamina,
        spirit: testPlayer.spirit
      },
      gearDistribution: gearCounts,
      skillPoints: testPlayer.skillPoints,
      relicLevels: relicLevels
    };

    this.results.push(result);

    // Stop combat before restoring
    this.combatService.clearAllTimeouts();
    this.combatService.combatEnded = true;

    // Restore original game state
    this.playerService.player = originalPlayer;
    this.combatService.is_testing_mode = originalAutoMode;
    this.combatService.is_slow_test_mode = originalFastMode;
    this.combatService.isPaused = originalPaused;
    this.combatService.onKillCallback = originalOnKillCallback;
  }

  private async waitForCombat(): Promise<void> {
    // No longer needed - we just poll for level changes
    return Promise.resolve();
  }

  private createTestPlayer(className: string): Player {
    // Create starting gear based on class
    const startingGear: Item[] = [];

    // Generate a starter weapon appropriate for the class
    startingGear.push(this.itemGenerator.generateItem(1, "Common", "Main Hand"));

    // Create a new player with fresh inventory
    const player = new Player(new InventorySet(startingGear), 1);

    player.currentHp = player.maxHp;
    player.currentMana = player.maxMana;

    return player;
  }


  pauseTests(): void {
    this.isPaused = true;
  }

  resumeTests(): void {
    this.isPaused = false;
  }

  cancelTests(): void {
    this.isPaused = true;
    this.isRunning = false;
  }

  exportToJSON(): void {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filename = `balance_test_${timestamp}.json`;

    const data = {
      config: this.config,
      timestamp: new Date().toISOString(),
      results: this.results
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  copyToClipboard(): void {
    const data = {
      config: this.config,
      timestamp: new Date().toISOString(),
      results: this.results
    };

    navigator.clipboard.writeText(JSON.stringify(data, null, 2)).then(() => {
      alert('Results copied to clipboard!');
    });
  }

  generateMarkdownReport(): string {
    let markdown = '# Balance Test Report\n\n';
    markdown += `**Date**: ${new Date().toLocaleString()}\n`;
    markdown += `**Target Level**: ${this.config.targetLevel}\n`;
    markdown += `**RNG Seed**: ${this.config.rngSeed}\n\n`;

    markdown += '## Results Summary\n\n';
    markdown += '| Class | Time (s) | Final Level | Total Kills | Kill Rate | Avg DPS | Deaths |\n';
    markdown += '|-------|----------|-------------|-------------|-----------|---------|--------|\n';

    this.results.forEach(r => {
      markdown += `| ${r.className} | ${r.timeElapsed.toFixed(2)} | ${r.finalLevel} | ${r.totalKills} | ${r.killRate.toFixed(2)}/s | ${r.averageDPS.toFixed(0)} | ${r.deathCount} |\n`;
    });

    markdown += '\n## Detailed Stats\n\n';

    this.results.forEach(r => {
      markdown += `### ${r.className}\n\n`;
      markdown += `**Final Stats**:\n`;
      markdown += `- Strength: ${r.finalStats.strength}\n`;
      markdown += `- Agility: ${r.finalStats.agility}\n`;
      markdown += `- Intellect: ${r.finalStats.intellect}\n`;
      markdown += `- Stamina: ${r.finalStats.stamina}\n`;
      markdown += `- Spirit: ${r.finalStats.spirit}\n\n`;

      markdown += `**Gear Distribution**:\n`;
      Object.entries(r.gearDistribution).forEach(([rarity, count]) => {
        markdown += `- ${rarity}: ${count}\n`;
      });
      markdown += '\n';
    });

    return markdown;
  }

  downloadMarkdownReport(): void {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filename = `balance_report_${timestamp}.md`;

    const markdown = this.generateMarkdownReport();
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getProgressPercentage(className: string): number {
    const level = this.currentProgress.get(className) || 0;
    return (level / this.config.targetLevel) * 100;
  }

  getElapsedTime(): string {
    if (!this.isRunning && !this.results.length) return '0:00';

    const elapsed = (Date.now() - this.startTime) / 1000;
    const minutes = Math.floor(elapsed / 60);
    const seconds = Math.floor(elapsed % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}

