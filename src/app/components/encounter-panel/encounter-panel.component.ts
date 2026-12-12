import { trackByIndex } from '../track-by';
import { Component, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { DisplayTickService } from '../../services/display-tick.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { EncounterService } from '../../services/encounter.service';
import {
  RiskPolicy,
  RISK_POLICIES,
  ENCOUNTER_TIERS,
  EncounterTier,
  Danger
} from '../../models/encounter.model';
import { MONSTER_AFFIXES, AffixId } from '../../models/monster-affix.model';

/**
 * Shows what the player is fighting and lets them set their risk appetite.
 *
 * If harder monsters drop better loot, the player has to be able to see *why* a monster
 * is harder and what it is worth - otherwise a loss reads as arbitrary scaling rather
 * than a meaningful counter. Danger is deliberately shown as three coarse bands rather
 * than an exact win percentage; some uncertainty is healthy.
 */
@Component({
    selector: 'app-encounter-panel',
    templateUrl: './encounter-panel.component.html',
    styleUrls: ['./encounter-panel.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class EncounterPanelComponent implements OnInit, OnDestroy, DoCheck {
  readonly trackByIndex = trackByIndex;
  readonly policies = Object.values(RISK_POLICIES);

  constructor(
    private combatService: CombatManagerService,
    private encounterService: EncounterService,
    private cdr: ChangeDetectorRef,
    private displayTick: DisplayTickService
  ) {}

  private lastSignature = '';
  private refreshSub?: Subscription;

  /**
   * Every value shown is a read of combat state with no stream behind it, so a short timer (and
   * ngDoCheck) compares a signature of what the template shows and redraws only when it moves.
   */
  ngOnInit(): void {
    this.refreshSub = this.displayTick.tick$.subscribe(() => this.refreshIfChanged(true));
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
  }

  ngDoCheck(): void {
    this.refreshIfChanged(false);
  }

  private refreshIfChanged(redrawNow: boolean): void {
    const sig = [this.policy, this.isRecovering, this.deathStreak, this.monsterName, this.monsterLevel,
      this.monsterRarity, this.rareSpawn, this.goblinSecondsLeft, this.tier, this.danger, this.lootMultiplier,
      this.affixes.map(a => a.name).join(',')].join('|');
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      if (redrawNow) this.cdr.detectChanges(); else this.cdr.markForCheck();
    }
  }

  get policy(): RiskPolicy {
    return this.encounterService.policy;
  }

  setPolicy(policy: RiskPolicy): void {
    this.encounterService.setPolicy(policy);
    this.cdr.markForCheck();
  }

  get isRecovering(): boolean {
    return this.encounterService.isRecovering;
  }

  get deathStreak(): number {
    return this.encounterService.deathStreak;
  }

  get monsterName(): string {
    return this.combatService._currentMonster?.name ?? '';
  }

  get monsterLevel(): number {
    return Math.round(this.combatService._currentMonster?.level ?? 0);
  }

  get monsterRarity(): string {
    return this.combatService._currentMonster?.rarity ?? 'Common';
  }

  get rareSpawn(): 'goblin' | 'mimic' | null {
    return this.combatService.rareSpawn;
  }

  /** Seconds before a Treasure Goblin escapes, or null. */
  get goblinSecondsLeft(): number | null {
    return this.combatService.goblinSecondsLeft;
  }

  get tier(): EncounterTier | null {
    return this.combatService.currentEncounter?.tier ?? null;
  }

  get tierDescription(): string {
    const tier = this.tier;
    return tier ? ENCOUNTER_TIERS[tier].description : '';
  }

  get danger(): Danger | null {
    return this.combatService.currentEncounter?.danger ?? null;
  }

  get lootMultiplier(): number {
    return this.combatService.currentEncounter?.lootMultiplier ?? 1;
  }

  /** Loot bonus as a percentage above baseline, for display. */
  get lootBonusPercent(): number {
    return Math.round((this.lootMultiplier - 1) * 100);
  }

  get affixes(): { name: string; description: string; counters: string; icon: string }[] {
    const ids = (this.combatService.currentEncounter?.affixes ?? []) as AffixId[];
    return ids.map(id => ({
      name: MONSTER_AFFIXES[id].name,
      description: MONSTER_AFFIXES[id].description,
      counters: MONSTER_AFFIXES[id].counters,
      icon: `assets/gen/ui/afx_${id}.webp`
    }));
  }

  get isDangerous(): boolean {
    return this.danger === 'Dangerous';
  }

  get dangerClass(): string {
    switch (this.danger) {
      case 'Favored': return 'danger-favored';
      case 'Even': return 'danger-even';
      case 'Dangerous': return 'danger-high';
      default: return '';
    }
  }
}
