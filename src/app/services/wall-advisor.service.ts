import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { GameEventsService } from './game-events.service';
import { CombatManagerService } from './combat-manager.service';
import { PlayerManagementService } from './player-management.service';
import { RunHistoryService } from './run-history.service';
import { EncounterService } from './encounter.service';
import { attacksDps } from '../engine/fight-engine';
import { MONSTER_AFFIXES } from '../models/monster-affix.model';
import { FeatureUnlockService } from './feature-unlock.service';
import { RiskPolicy } from '../models/encounter.model';

/** Failed attempts on one gate before the advisor speaks. */
export const WALL_ATTEMPTS = 3;

export type AdviceKind = 'reforge' | 'research' | 'smithing' | 'safer-policy' | 'keep-pushing';

export interface AdviceOption {
  kind: AdviceKind;
  label: string;
  detail: string;
  /** Expected payoff, higher first. Only the order matters. */
  score: number;
}

export interface WallAdvice {
  gateLevel: number;
  bossName: string;
  attempts: number;
  cause: { monsterDps: number; playerEhp: number; counterAffixes: string[] };
  options: AdviceOption[];
}

/** Inputs to the pure ranking, gathered by the service. Null = option unavailable. */
export interface AdviceInputs {
  reforge: { currentDps: number; projectedDps: number; nextTier: string } | null;
  research: { key: string; label: string; cost: number; credits: number } | null;
  smithing: { slot: string; cost: number; gold: number; gainPct: number } | null;
  policy: RiskPolicy;
  /** Next locked feature among those the advisor would suggest, for the fallback hint. */
  nextLocked?: { name: string; level: number } | null;
}

/** Rank the available options by expected payoff. Unaffordable or pointless options are dropped. */
export function rankAdviceOptions(i: AdviceInputs): AdviceOption[] {
  const out: AdviceOption[] = [];
  if (i.reforge && i.reforge.currentDps > 0 && i.reforge.projectedDps > i.reforge.currentDps) {
    const gainPct = (i.reforge.projectedDps / i.reforge.currentDps - 1) * 100;
    out.push({
      kind: 'reforge',
      label: `Reforge into ${i.reforge.nextTier}`,
      detail: `Starting DPS ${Math.round(i.reforge.currentDps)} to ${Math.round(i.reforge.projectedDps)} (+${Math.round(gainPct)}%).`,
      score: 20 + Math.min(60, gainPct)
    });
  }
  if (i.research && i.research.credits >= i.research.cost) {
    out.push({
      kind: 'research',
      label: `Research ${i.research.label}`,
      detail: `Costs ${i.research.cost} of your ${Math.floor(i.research.credits)} credits.`,
      score: 12
    });
  }
  if (i.smithing && i.smithing.gold >= i.smithing.cost) {
    out.push({
      kind: 'smithing',
      label: `Reinforce your ${i.smithing.slot}`,
      detail: `Your weakest slot: +${Math.round(i.smithing.gainPct)}% for ${i.smithing.cost} gold.`,
      score: 5 + Math.min(10, i.smithing.gainPct / 2)
    });
  }
  if (i.policy !== 'Safe') {
    out.push({
      kind: 'safer-policy',
      label: 'Switch to the Safe policy',
      detail: `You are on ${i.policy}. Safe avoids the toughest encounters while you build up.`,
      score: 8
    });
  }
  if (!out.length && i.nextLocked) {
    out.push({
      kind: 'keep-pushing',
      label: `Keep pushing: ${i.nextLocked.name} unlocks at level ${i.nextLocked.level}`,
      detail: 'More ways to get stronger open up as you climb.',
      score: 1
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

/**
 * Diagnoses a wall: after WALL_ATTEMPTS losses on one boss gate it publishes advice$
 * (what beat you, and ranked ways forward). Cleared on bossClear or rebirth.
 */
@Injectable({ providedIn: 'root' })
export class WallAdvisorService {
  readonly advice$ = new BehaviorSubject<WallAdvice | null>(null);
  private gate: number | null = null;
  private attempts = 0;

  constructor(
    events: GameEventsService,
    private combat: CombatManagerService,
    private pms: PlayerManagementService,
    private runHistory: RunHistoryService,
    private encounters: EncounterService,
    private unlocks: FeatureUnlockService
  ) {
    events.events$.subscribe(e => {
      if (e.type === 'death') this.onDeath();
      else if (e.type === 'bossClear' || e.type === 'rebirth') this.clear();
    });
  }

  get advice(): WallAdvice | null { return this.advice$.value; }

  clear(): void {
    this.gate = null;
    this.attempts = 0;
    if (this.advice$.value) this.advice$.next(null);
  }

  private onDeath(): void {
    if (!this.combat.isBossGated && this.combat.currentBossLevel === null) return;
    const level = this.combat.currentBossLevel ?? this.pms.player.level;
    if (level !== this.gate) { this.gate = level; this.attempts = 0; }
    this.attempts++;
    if (this.attempts >= WALL_ATTEMPTS) this.advice$.next(this.build(level));
  }

  private build(level: number): WallAdvice {
    const monster = this.combat._currentMonster;
    const affixes = this.combat.currentEncounter?.affixes ?? monster.affixes ?? [];
    const counterAffixes: string[] = [];
    for (const id of affixes) {
      const counters = MONSTER_AFFIXES[id]?.counters;
      if (counters) counterAffixes.push(counters);
    }
    return {
      gateLevel: level,
      bossName: monster.name,
      attempts: this.attempts,
      cause: {
        monsterDps: Math.round(attacksDps(this.combat.monsterAttacks)),
        playerEhp: this.pms.player.EHP,
        counterAffixes
      },
      options: rankAdviceOptions(this.gather())
    };
  }

  private gather(): AdviceInputs {
    const pms = this.pms;
    const prev = this.runHistory.previousRun;
    const u = this.unlocks;
    const preview = u.isUnlocked('prestige') && pms.canUpgradeWeapon
      ? pms.buildRebirthPreview(Math.max(this.runHistory.bestPeakLevel, pms.player.level), prev ? prev.durationSeconds : null)
      : null;

    const researchKey = pms.isResearchMaxed('defensiveTraining') ? 'combatMastery' : 'defensiveTraining';
    const research = !u.isUnlocked('research') || pms.isResearchMaxed(researchKey) ? null : {
      key: researchKey,
      label: researchKey === 'combatMastery' ? 'Combat Mastery' : 'Defensive Training',
      cost: pms.getResearchUpgradeCost(researchKey),
      credits: pms.researchCredits
    };

    let weakest: { slot: string; level: number; reinforce: number } | null = null;
    pms.playerSet.slots.forEach((item, slot) => {
      if (!weakest || item.level < weakest.level) weakest = { slot, level: item.level, reinforce: item.reinforceLevel || 0 };
    });
    const w = weakest as { slot: string; level: number; reinforce: number } | null;
    const smithing = u.isUnlocked('smithing') && w ? {
      slot: w.slot,
      cost: Math.ceil(w.level * (w.reinforce + 1)),
      gold: pms.gold,
      gainPct: 10 / (1 + 0.1 * w.reinforce)
    } : null;

    const gated: { key: 'smithing' | 'research' | 'prestige'; name: string }[] = [
      { key: 'smithing', name: 'Smithing' }, { key: 'research', name: 'Research' }, { key: 'prestige', name: 'Prestige' }
    ];
    const locked = gated.filter(g => !u.isUnlocked(g.key)).map(g => ({ name: g.name, level: u.getUnlockLevel(g.key) }));
    const nextLocked = locked.length ? locked.reduce((a, b) => (b.level < a.level ? b : a)) : null;

    return {
      reforge: preview && preview.unlocked
        ? { currentDps: preview.currentStartingDps, projectedDps: preview.projectedStartingDps, nextTier: preview.nextWeaponTier }
        : null,
      research,
      smithing,
      policy: this.encounters.policy,
      nextLocked
    };
  }
}
