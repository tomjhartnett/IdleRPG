import { trackByIndex } from '../track-by';
import { Component, ChangeDetectionStrategy } from '@angular/core';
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
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class EncounterPanelComponent {
  readonly trackByIndex = trackByIndex;
  readonly policies = Object.values(RISK_POLICIES);

  constructor(
    private combatService: CombatManagerService,
    private encounterService: EncounterService
  ) {}

  get policy(): RiskPolicy {
    return this.encounterService.policy;
  }

  setPolicy(policy: RiskPolicy): void {
    this.encounterService.setPolicy(policy);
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
