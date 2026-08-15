import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import {
  EncounterPlan,
  RiskPolicy,
  planEncounter,
  allowedTiersAfterDeaths,
  rollTier,
  rollAffixes,
  ENCOUNTER_TIERS,
  estimateWinChance,
  dangerFromWinChance,
  TIER_ORDER
} from '../models/encounter.model';
import { affixLootBonus } from '../models/monster-affix.model';

/**
 * Owns the player's risk policy and rolls the next encounter.
 *
 * Difficulty is a distribution rather than a global dial, and the player's only control
 * is a policy chosen up front. That suits an idle game: it is a management decision, not
 * a per-fight reaction.
 *
 * Also tracks consecutive deaths so a build that cannot beat the current danger band gets
 * steered back down instead of grinding against an unwinnable encounter forever.
 */
@Injectable({
  providedIn: 'root'
})
export class EncounterService {
  private policySubject = new BehaviorSubject<RiskPolicy>('Balanced');
  private currentSubject = new BehaviorSubject<EncounterPlan | null>(null);

  /** Consecutive losses; resets on any win. */
  private consecutiveDeaths = 0;

  /**
   * Seconds of forced downtime after a loss.
   *
   * The real penalty for losing is time and forfeited loot, never permanent progress.
   */
  readonly recoverySeconds = 3;

  getPolicy(): Observable<RiskPolicy> {
    return this.policySubject.asObservable();
  }

  get policy(): RiskPolicy {
    return this.policySubject.value;
  }

  setPolicy(policy: RiskPolicy): void {
    this.policySubject.next(policy);
  }

  getCurrentEncounter(): Observable<EncounterPlan | null> {
    return this.currentSubject.asObservable();
  }

  get current(): EncounterPlan | null {
    return this.currentSubject.value;
  }

  get deathStreak(): number {
    return this.consecutiveDeaths;
  }

  /** True while the player is being steered to easier fights after repeated losses. */
  get isRecovering(): boolean {
    return this.consecutiveDeaths >= 2;
  }

  /**
   * Roll the next encounter for the given player and base monster stats.
   * `random` is injectable so the simulation can drive this deterministically.
   */
  planNext(
    stats: {
      playerDps: number;
      playerEhp: number;
      baseMonsterHp: number;
      baseMonsterDps: number;
    },
    random: () => number = Math.random
  ): EncounterPlan {
    const allowed = allowedTiersAfterDeaths(this.consecutiveDeaths);

    let plan: EncounterPlan;

    if (allowed.length === TIER_ORDER.length) {
      plan = planEncounter(this.policy, random, stats);
    } else {
      // After repeated deaths the tier pool is capped, so build the plan directly from
      // the restricted list rather than letting the policy roll freely.
      const tier = rollTier(this.policy, random, allowed);
      const def = ENCOUNTER_TIERS[tier];
      const affixes = rollAffixes(def.affixCount, random);
      const monsterHp = stats.baseMonsterHp * def.powerMultiplier;
      const monsterDps = stats.baseMonsterDps * def.powerMultiplier;
      const winChance = estimateWinChance(
        stats.playerDps, stats.playerEhp, monsterHp, monsterDps, affixes
      );

      plan = {
        tier,
        affixes,
        powerMultiplier: def.powerMultiplier,
        lootMultiplier: def.lootMultiplier + affixLootBonus(affixes),
        danger: dangerFromWinChance(winChance),
        estimatedWinChance: winChance
      };
    }

    this.currentSubject.next(plan);
    return plan;
  }

  recordWin(): void {
    this.consecutiveDeaths = 0;
  }

  recordLoss(): void {
    this.consecutiveDeaths++;
  }

  reset(): void {
    this.consecutiveDeaths = 0;
    this.currentSubject.next(null);
  }

  getSaveData(): { policy: RiskPolicy } {
    return { policy: this.policy };
  }

  loadSaveData(data: { policy?: RiskPolicy } | undefined): void {
    this.policySubject.next(data?.policy ?? 'Balanced');
    this.consecutiveDeaths = 0;
    this.currentSubject.next(null);
  }
}
