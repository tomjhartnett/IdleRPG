import { trackByIndex, trackByKey } from '../track-by';

import { Component, Inject, DOCUMENT, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { CombatManagerService } from '../../services/combat-manager.service';
import { runSimulation } from '../../simulation/sim-engine';
import { SimClass, SimResult } from '../../simulation/sim-types';
import { random } from '../../utils/rng';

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
  /** Simulated in-game seconds, not wall clock. */
  timeElapsed: number;
  targetLevel: number;
  finalLevel: number;
  highestLevel: number;
  totalKills: number;
  killRate: number;
  averageDPS: number;
  deathCount: number;
  rebirths: number;
  goldEarned: number;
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
  warnings: string[];
  /** Wall-clock milliseconds the simulation took. */
  computeMs: number;
}

/**
 * Dev balance harness.
 *
 * Previously this drove the live CombatManagerService in wall-clock time and polled
 * it every 50ms, which meant a level-200 test took minutes, mutated the player's
 * actual game state, ignored its own rngSeed, and reported averageDPS as a hardcoded
 * 0. It now delegates to the headless simulation engine: same game math, no timers,
 * fully seeded, and a full run completes in milliseconds without touching live state.
 */
@Component({
    selector: 'app-dev-page',
    templateUrl: './dev-page.component.html',
    styleUrls: ['./dev-page.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class DevPageComponent {
  readonly trackByIndex = trackByIndex;
  readonly trackByKey = trackByKey;
  config: TestConfig = {
    targetLevel: 200,
    testWarrior: true,
    testRogue: true,
    testMage: true,
    headlessMode: true,
    rngSeed: 1
  };

  isRunning = false;
  isPaused = false;
  currentProgress: Map<string, number> = new Map();
  results: ClassTestResult[] = [];
  startTime: number = 0;

  constructor(private router: Router, private combatService: CombatManagerService, @Inject(DOCUMENT) private doc: Document, private cdr: ChangeDetectorRef) {}

  /** Dev tool: 1000x combat speed (ignored outside dev mode) or back to 1x. */
  setTurbo(on: boolean): void {
    if (on) this.combatService.setSpeed(1000, { dev: true });
    else this.combatService.setSpeed(1);
  }


  returnToMenu(): void {
    this.router.navigate(['/menu']);
  }

  randomizeSeed(): void {
    // Kept as an explicit action so a run is reproducible unless you ask otherwise.
    this.config.rngSeed = Math.floor(random() * 2_147_483_647);
  }

  async runTests(): Promise<void> {
    if (this.isRunning) return;

    this.isRunning = true;
    this.isPaused = false;
    this.results = [];
    this.currentProgress.clear();
    this.startTime = Date.now();

    const classesToTest: SimClass[] = [];
    if (this.config.testWarrior) classesToTest.push('warrior');
    if (this.config.testRogue) classesToTest.push('rogue');
    if (this.config.testMage) classesToTest.push('mage');

    for (const playerClass of classesToTest) {
      if (this.isPaused) break;

      this.currentProgress.set(playerClass, 0);

      // Yield to the browser so the progress bar can paint between runs.
      this.cdr.markForCheck();
      await this.nextFrame();

      const result = runSimulation({
        targetLevel: this.config.targetLevel,
        seed: this.config.rngSeed,
        playerClass,
        maxFights: 200_000,
        sampleEveryFights: Math.max(1, Math.floor(this.config.targetLevel / 4))
      });

      this.results.push(this.toClassResult(playerClass, result));
      this.currentProgress.set(playerClass, result.highestLevel);
      this.cdr.markForCheck();
    }

    this.isRunning = false;
    this.cdr.markForCheck();
  }

  private toClassResult(playerClass: SimClass, r: SimResult): ClassTestResult {
    return {
      className: playerClass,
      timeElapsed: r.timeSeconds,
      targetLevel: r.config.targetLevel,
      finalLevel: r.finalLevel,
      highestLevel: r.highestLevel,
      totalKills: r.wins,
      killRate: r.timeSeconds > 0 ? r.wins / r.timeSeconds : 0,
      averageDPS: r.finalStats.dps,
      deathCount: r.deaths,
      rebirths: r.rebirths,
      goldEarned: r.goldEarned,
      finalStats: {
        strength: r.finalStats.strength,
        agility: r.finalStats.agility,
        intellect: r.finalStats.intellect,
        stamina: r.finalStats.stamina,
        spirit: r.finalStats.spirit
      },
      gearDistribution: r.lootByRarity,
      skillPoints: 0,
      relicLevels: [],
      warnings: r.warnings,
      computeMs: r.computeMs
    };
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
    this.download(
      `balance_test_${timestamp}.json`,
      JSON.stringify({ config: this.config, timestamp: new Date().toISOString(), results: this.results }, null, 2),
      'application/json'
    );
  }

  copyToClipboard(): void {
    const data = {
      config: this.config,
      timestamp: new Date().toISOString(),
      results: this.results
    };

    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
  }

  generateMarkdownReport(): string {
    let markdown = '# Balance Test Report\n\n';
    markdown += `**Date**: ${new Date().toLocaleString()}\n`;
    markdown += `**Target Level**: ${this.config.targetLevel}\n`;
    markdown += `**RNG Seed**: ${this.config.rngSeed}\n\n`;

    markdown += '## Results Summary\n\n';
    markdown += '| Class | Sim time (s) | Peak Level | Kills | Kill Rate | DPS | Deaths | Rebirths | Gold |\n';
    markdown += '|-------|--------------|------------|-------|-----------|-----|--------|----------|------|\n';

    this.results.forEach(r => {
      markdown += `| ${r.className} | ${r.timeElapsed} | ${r.highestLevel} | ${r.totalKills} | ` +
        `${r.killRate.toFixed(3)}/s | ${r.averageDPS.toFixed(0)} | ${r.deathCount} | ` +
        `${r.rebirths} | ${r.goldEarned} |\n`;
    });

    markdown += '\n## Detailed Stats\n\n';

    this.results.forEach(r => {
      markdown += `### ${r.className}\n\n`;
      markdown += `Computed in ${r.computeMs}ms.\n\n`;
      markdown += `**Final Stats**:\n`;
      markdown += `- Strength: ${r.finalStats.strength}\n`;
      markdown += `- Agility: ${r.finalStats.agility}\n`;
      markdown += `- Intellect: ${r.finalStats.intellect}\n`;
      markdown += `- Stamina: ${r.finalStats.stamina}\n`;
      markdown += `- Spirit: ${r.finalStats.spirit}\n\n`;

      markdown += `**Loot by rarity**:\n`;
      Object.entries(r.gearDistribution).forEach(([rarity, count]) => {
        markdown += `- ${rarity}: ${count}\n`;
      });

      if (r.warnings.length) {
        markdown += `\n**Warnings**:\n`;
        r.warnings.forEach(w => { markdown += `- ${w}\n`; });
      }
      markdown += '\n';
    });

    return markdown;
  }

  downloadMarkdownReport(): void {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    this.download(`balance_report_${timestamp}.md`, this.generateMarkdownReport(), 'text/markdown');
  }

  private download(filename: string, contents: string, mime: string): void {
    const blob = new Blob([contents], { type: mime });
    const view = this.doc.defaultView ?? window;
    const url = view.URL.createObjectURL(blob);
    const link = this.doc.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    view.URL.revokeObjectURL(url);
  }

  private nextFrame(): Promise<void> {
    return new Promise(resolve => requestAnimationFrame(() => resolve()));
  }

  getProgressPercentage(className: string): number {
    const level = this.currentProgress.get(className) || 0;
    return Math.min(100, (level / this.config.targetLevel) * 100);
  }

  getElapsedTime(): string {
    if (!this.isRunning && !this.results.length) return '0:00';

    const elapsed = (Date.now() - this.startTime) / 1000;
    const minutes = Math.floor(elapsed / 60);
    const seconds = Math.floor(elapsed % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}
