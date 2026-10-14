import { Injectable, OnDestroy } from '@angular/core';
import { CombatManagerService } from './combat-manager.service';
import { PlayerManagementService } from './player-management.service';
import { PrestigeService } from './prestige.service';
import { RelicManagerService } from './relic-manager.service';
import { gatedXp, xpToNextLevelFor } from '../engine/rewards';
import { bossZoneForMilestone } from '../engine/zones';

/** Per game-second rates, measured after all multipliers. */
export interface OfflineRates {
  kills: number;
  gold: number;
  xp: number;
  credits: number;
}

export interface OfflineSnapshot {
  rates: OfflineRates | null;
  lastSeen: number;
  restedXp?: number;
}

export interface WelcomeBackSummary {
  awaySec: number;
  fights: number;
  xp: number;
  levels: number;
  gold: number;
  credits: number;
  restedGained?: number;
  gated: boolean;
  bossName: string | null;
}

/**
 * D13 offline progress. While the game runs it samples the kill, gold, XP and credit
 * rates every 30s (normalised by combat speed, smoothed by an EMA). When the player
 * returns after more than a minute away it pays rate x away x 0.5, capped at 8 hours.
 */
@Injectable({ providedIn: 'root' })
export class OfflineProgressService implements OnDestroy {
  static readonly SAMPLE_MS = 30_000;
  static readonly MAX_AWAY_SEC = 8 * 3600;
  static readonly MIN_AWAY_SEC = 60;
  static readonly EFFICIENCY = 0.5;
  static readonly EMA_ALPHA = 0.2;
  /** A tab hidden for longer than this is settled by this service, not the live loop. */
  static readonly HIDDEN_CLAIM_MS = 120_000;
  /** Rested pool gained per away hour, as a fraction of the XP to the next level. */
  static readonly REST_PER_HOUR = 0.25;

  get restedXp(): number { return this.combat.restedXp; }
  get restedCap(): number { return this.combat.restedCap; }
  get rested$() { return this.combat.rested$; }

  rates: OfflineRates | null = null;
  lastSeen = 0;

  private last: { kills: number; gold: number; xp: number; credits: number; t: number; speed: number } | null = null;
  private timer?: any;
  private hiddenAt: number | null = null;
  private readonly onVisibility = () => this.handleVisibility();
  /** Called with a summary when a claim happens while playing (tab returned). */
  onWelcomeBack?: (s: WelcomeBackSummary) => void;

  constructor(
    private combat: CombatManagerService,
    private player: PlayerManagementService,
    private prestige: PrestigeService,
    private relics: RelicManagerService
  ) {}

  /** Begin sampling. Call when a game is loaded. */
  start(): void {
    this.stop();
    this.baseline();
    this.lastSeen = Date.now();
    this.timer = setInterval(() => this.sample(), OfflineProgressService.SAMPLE_MS);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibility);
    }
  }

  stop(): void {
    if (this.timer) { clearInterval(this.timer); this.timer = undefined; }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibility);
    }
    this.hiddenAt = null;
  }

  ngOnDestroy(): void { this.stop(); }

  /** Total XP ever banked at the current level (levels below + xp into this one). */
  totalXp(): number {
    const p = this.player.player;
    let sum = p.xp;
    for (let l = 1; l < p.level; l++) sum += xpToNextLevelFor(l);
    return sum;
  }

  private baseline(): void {
    this.last = {
      kills: this.combat.totalKills,
      gold: this.player.gold,
      xp: this.totalXp(),
      credits: this.player.researchCredits,
      t: Date.now(),
      speed: this.combat.speed
    };
  }

  /** Take one sample. Public so specs can drive it. */
  sample(now: number = Date.now()): void {
    const prev = this.last;
    const speed = this.combat.speed;
    const cur = {
      kills: this.combat.totalKills,
      gold: this.player.gold,
      xp: this.totalXp(),
      credits: this.player.researchCredits,
      t: now,
      speed
    };
    this.last = cur;
    this.lastSeen = now;
    if (!prev || prev.speed !== speed) return; // speed changed mid-interval: skip
    const realSec = (now - prev.t) / 1000;
    if (realSec <= 0) return;
    const gameSec = realSec * speed;
    const measured: OfflineRates = {
      kills: Math.max(0, cur.kills - prev.kills) / gameSec,
      gold: Math.max(0, cur.gold - prev.gold) / gameSec,
      xp: Math.max(0, cur.xp - prev.xp) / gameSec,
      credits: Math.max(0, cur.credits - prev.credits) / gameSec
    };
    if (!this.rates) { this.rates = measured; return; }
    const a = OfflineProgressService.EMA_ALPHA;
    const r = this.rates;
    this.rates = {
      kills: r.kills + a * (measured.kills - r.kills),
      gold: r.gold + a * (measured.gold - r.gold),
      xp: r.xp + a * (measured.xp - r.xp),
      credits: r.credits + a * (measured.credits - r.credits)
    };
  }

  getSnapshot(): OfflineSnapshot {
    return { rates: this.rates ? { ...this.rates } : null, lastSeen: Date.now(), restedXp: this.combat.restedXp };
  }

  restore(snap: OfflineSnapshot | null | undefined): void {
    const r = snap?.rates;
    const ok = !!r && [r.kills, r.gold, r.xp, r.credits].every(v => typeof v === 'number' && isFinite(v) && v >= 0);
    this.rates = ok ? { ...r! } : null;
    this.lastSeen = typeof snap?.lastSeen === 'number' ? snap.lastSeen : 0;
    this.last = null;
    this.combat.setRested(snap?.restedXp ?? 0);
  }

  reset(): void {
    this.rates = null;
    this.lastSeen = 0;
    this.last = null;
    this.combat.setRested(0);
  }

  /**
   * Pay out for the time since lastSeen. Returns null when there is nothing to award
   * (under a minute away, or no rate history).
   */
  claim(now: number = Date.now()): WelcomeBackSummary | null {
    const seen = this.lastSeen;
    this.lastSeen = now;
    this.baseline();
    if (!seen) return null;
    const restedGained = this.accrueRested(seen, now);
    if (!this.rates) return null;
    return this.award(seen, now, restedGained);
  }

  /** Banks rested XP for the time away. Returns the amount actually gained. */
  private accrueRested(from: number, now: number): number {
    const away = Math.min(Math.max(0, (now - from) / 1000), OfflineProgressService.MAX_AWAY_SEC);
    if (away <= OfflineProgressService.MIN_AWAY_SEC) return 0;
    const need = xpToNextLevelFor(this.player.player.level);
    return Math.floor(this.combat.addRested((away / 3600) * need * OfflineProgressService.REST_PER_HOUR));
  }

  private award(from: number, now: number, restedGained = 0): WelcomeBackSummary | null {
    const rates = this.rates!;
    const away = Math.min(Math.max(0, (now - from) / 1000), OfflineProgressService.MAX_AWAY_SEC);
    if (away <= OfflineProgressService.MIN_AWAY_SEC) return null;
    const k = away * OfflineProgressService.EFFICIENCY;

    const fights = Math.floor(rates.kills * k);
    const gold = Math.floor(rates.gold * k);
    const credits = Math.floor(rates.credits * k);
    const rawXp = Math.floor(rates.xp * k);
    if (fights <= 0 && gold <= 0 && credits <= 0 && rawXp <= 0) return null;

    const p = this.player.player;
    const startLevel = p.level;
    const xp = gatedXp(p.level, p.xp, rawXp, this.combat.bossesClearedThisRun);
    if (xp > 0) p.addExp(xp);
    // Level-ups here bypass the combat loop, so rescale set pieces now.
    if (p.level !== startLevel) this.player.updateAllBonuses?.();
    const levels = p.level - startLevel;

    this.combat.totalKills += fights;
    // Rates were measured after multipliers: add directly, not through addGold.
    this.player.gold += gold;
    if (credits > 0) this.player.awardResearchCredits(credits);
    if (fights > 0) this.prestige.addXp(fights);
    if (xp > 0) this.relics.addExp(xp);

    const gated = this.combat.isBossGated;
    const bossLevel = this.combat.currentBossLevel ?? p.level;
    return {
      awaySec: away, fights, xp, levels, gold, credits, restedGained, gated,
      bossName: gated ? bossZoneForMilestone(bossLevel).bossName : null
    };
  }

  private handleVisibility(): void {
    if (typeof document === 'undefined') return;
    const now = Date.now();
    if (document.visibilityState === 'hidden') {
      this.hiddenAt = now;
      return;
    }
    const hiddenAt = this.hiddenAt;
    this.hiddenAt = null;
    if (hiddenAt === null || now - hiddenAt <= OfflineProgressService.HIDDEN_CLAIM_MS) return;
    // The loop catches up at most 60s per tick; settle the hidden period here.
    const restedGained = this.accrueRested(hiddenAt, now);
    const summary = this.rates ? this.award(hiddenAt, now, restedGained) : null;
    this.lastSeen = now;
    this.baseline();
    if (summary && this.onWelcomeBack) this.onWelcomeBack(summary);
  }
}
