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
import { RelicManagerService } from './relic-manager.service';

/** Failed attempts on one gate before the advisor speaks. */
export const WALL_ATTEMPTS = 3;
/** Options shown at most. */
export const MAX_OPTIONS = 3;

export type AdviceKind = 'skills' | 'relic' | 'reforge' | 'research' | 'smithing' | 'safer-policy' | 'keep-pushing';

export type DeathCause = 'boss' | 'mob';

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
  /** What has been killing the player lately: the gate boss or regular monsters. */
  deathCause: DeathCause;
  cause: { monsterDps: number; playerEhp: number; counterAffixes: string[] };
  options: AdviceOption[];
}

/** Inputs to the pure ranking, gathered by the service. Null = option unavailable. */
export interface AdviceInputs {
  /** Who has been killing the player. Default 'boss'. */
  deathCause?: DeathCause;
  skillPoints?: number;
  /** empty = a usable relic slot is empty; better = an unequipped relic outlevels the equipped one. */
  relic?: { kind: 'empty' | 'better'; name: string } | null;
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
  const mob = i.deathCause === 'mob';
  if (i.skillPoints && i.skillPoints > 0) {
    out.push({
      kind: 'skills',
      label: `Spend ${i.skillPoints} skill point${i.skillPoints === 1 ? '' : 's'}`,
      detail: 'Unspent points are free power. Open Skills and raise a rank.',
      score: 100
    });
  }
  if (i.relic) {
    out.push({
      kind: 'relic',
      label: i.relic.kind === 'empty' ? 'Fill your empty relic slot' : `Equip ${i.relic.name}`,
      detail: i.relic.kind === 'empty'
        ? `A relic slot is empty. ${i.relic.name} would add its bonus at once.`
        : `${i.relic.name} is a higher level than the relic you wear.`,
      score: i.relic.kind === 'empty' ? 90 : 75
    });
  }
  if (i.reforge && i.reforge.currentDps > 0 && i.reforge.projectedDps > i.reforge.currentDps) {
    const gainPct = (i.reforge.projectedDps / i.reforge.currentDps - 1) * 100;
    out.push({
      kind: 'reforge',
      label: `Reforge into ${i.reforge.nextTier}`,
      detail: `Starting DPS ${Math.round(i.reforge.currentDps)} to ${Math.round(i.reforge.projectedDps)} (+${Math.round(gainPct)}%).`,
      score: 60 + Math.min(20, gainPct / 3)
    });
  }
  if (i.research && i.research.credits >= i.research.cost) {
    out.push({
      kind: 'research',
      label: `Research ${i.research.label}`,
      detail: `Costs ${i.research.cost} of your ${Math.floor(i.research.credits)} credits.`,
      score: 11
    });
  }
  if (i.smithing && i.smithing.gold >= i.smithing.cost) {
    out.push({
      kind: 'smithing',
      label: `Reinforce your ${i.smithing.slot}`,
      detail: `Your weakest slot: +${Math.round(i.smithing.gainPct)}% for ${i.smithing.cost} gold.`,
      score: 12 + Math.min(2, i.smithing.gainPct / 10)
    });
  }
  if (mob && i.policy !== 'Safe') {
    out.push({
      kind: 'safer-policy',
      label: 'Switch to the Safe policy',
      detail: `Regular monsters keep killing you on ${i.policy}. Safe avoids the toughest encounters.`,
      score: 70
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
  return out.sort((a, b) => b.score - a.score).slice(0, MAX_OPTIONS);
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
  /** True per recent death that happened in a boss fight (this gate only). */
  private recent: boolean[] = [];

  constructor(
    events: GameEventsService,
    private combat: CombatManagerService,
    private pms: PlayerManagementService,
    private runHistory: RunHistoryService,
    private encounters: EncounterService,
    private unlocks: FeatureUnlockService,
    private relics?: RelicManagerService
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
    this.recent = [];
    if (this.advice$.value) this.advice$.next(null);
  }

  private onDeath(): void {
    if (!this.combat.isBossGated && this.combat.currentBossLevel === null) return;
    const level = this.combat.currentBossLevel ?? this.pms.player.level;
    if (level !== this.gate) { this.gate = level; this.attempts = 0; this.recent = []; }
    this.attempts++;
    this.recent.push(this.combat.currentBossLevel !== null);
    if (this.recent.length > WALL_ATTEMPTS) this.recent.shift();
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
      deathCause: this.deathCause(),
      cause: {
        monsterDps: Math.round(attacksDps(this.combat.monsterAttacks)),
        playerEhp: this.pms.player.EHP,
        counterAffixes
      },
      options: rankAdviceOptions(this.gather())
    };
  }

  private deathCause(): DeathCause {
    const boss = this.recent.filter(b => b).length;
    return boss * 2 >= this.recent.length ? 'boss' : 'mob';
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

    const skillPoints = u.isUnlocked('skills') ? Math.floor(pms.player.skillPoints ?? 0) : 0;

    return {
      deathCause: this.deathCause(),
      skillPoints,
      relic: this.relicAdvice(),
      reforge: preview && preview.unlocked
        ? { currentDps: preview.currentStartingDps, projectedDps: preview.projectedStartingDps, nextTier: preview.nextWeaponTier }
        : null,
      research,
      smithing,
      policy: this.encounters.policy,
      nextLocked
    };
  }

  private relicAdvice(): AdviceInputs['relic'] {
    const r = this.relics;
    if (!r || !this.unlocks.isUnlocked('relics')) return null;
    const all = r.getRelicsSync();
    const ids = [r.getEquippedSync(), r.getEquipped2Sync()];
    const worn = all.filter(x => ids.includes(x.id));
    const free = all.filter(x => !x.ascended && !ids.includes(x.id));
    if (!free.length) return null;
    const slots = r.secondSlotUnlocked ? 2 : 1;
    const best = free.reduce((a, b) => (b.level > a.level ? b : a));
    if (worn.length < slots) return { kind: 'empty', name: best.name };
    const weakest = worn.reduce((a, b) => (b.level < a.level ? b : a));
    return best.level > weakest.level ? { kind: 'better', name: best.name } : null;
  }
}
