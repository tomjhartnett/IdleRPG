import {Injectable, NgZone, OnDestroy, isDevMode} from '@angular/core';
import {PlayerManagementService} from "./player-management.service";
import {ItemGeneratorService} from "./item-generator.service";
import {Monster} from "../models/entity.model";
import {Item, Weapon} from "../models/item.model";
import {ItemFilterService} from "./item-filter.service";
import {RelicManagerService} from "./relic-manager.service";
import {PrestigeService} from "./prestige.service";
import {TutorialService} from "./tutorial.service";
import {FeatureUnlockService} from "./feature-unlock.service";
import {BehaviorSubject, Subscription} from "rxjs";
import {rollAttack} from "../utils/combat-math";
import {RunHistoryService} from "./run-history.service";
import {EncounterService} from "./encounter.service";
import {EncounterPlan} from "../models/encounter.model";
import {FightEngine, FightEvent, FightOutcome, MAX_FIGHT_SECONDS, monsterAttackProfile} from "../engine/fight-engine";
import {GameEventsService} from "./game-events.service";
import {GOBLIN_ESCAPE_SECONDS, GOBLIN_GOLD_MULTIPLIER, RareSpawnKind, rollRareSpawn, zoneForLevel} from "../engine/zones";
import {
  xpToNextLevelFor, BossPayout, WIN_PAUSE_SECONDS, baseGold, bossPayout, gatedXp, isBossAttempt, isGatedLevel, victoryXp
} from "../engine/rewards";
import {LootRouterService} from "./loot-router.service";
import {MonsterRarity, MonsterSpawnerService} from "./monster-spawner.service";
import {random} from "../utils/rng";

export type CombatSpeed = 1 | 2 | 5 | 1000;
export type CombatPhase = 'idle' | 'fighting' | 'won' | 'recovering' | 'awaitingLoot';

/** Real milliseconds between loop ticks. */
export const LOOP_INTERVAL_MS = 100;
/** A throttled background tab catches up by real elapsed time, capped at this per tick. */
export const MAX_CATCHUP_REAL_SECONDS = 60;
/**
 * Catch-up time beyond the per-tick cap (or the step guard) is carried into the next ticks
 * instead of dropped, up to this many real seconds' worth of game time. Beyond it, time is lost.
 */
export const MAX_BACKLOG_REAL_SECONDS = 300;
/** Safety cap on phase transitions inside one advance() call. */
const MAX_STEPS_PER_ADVANCE = 5000;
/** Saves triggered by kills are throttled to one per this many real milliseconds. */
const KILL_SAVE_THROTTLE_MS = 2000;
const RECENT_ATTACKS_KEPT = 30;

/**
 * Drives the live fight loop (PLAN.md D1-D5).
 *
 * One setInterval converts real elapsed time into game time (x speed) and feeds it to a
 * pure FightEngine. Each fight is settled exactly once. Death pays nothing: it records
 * the loss, waits the recovery delay and starts the next fight. Combat keeps running on
 * every page; it halts only for an active tutorial, a pending manual loot decision, or
 * an explicit `isPaused`.
 *
 * CORE-7: loot rolling and routing live in LootRouterService and monster building in
 * MonsterSpawnerService; this service keeps the loop, fight settlement, rewards, run state and
 * its whole public API, delegating to them.
 */
@Injectable({
  providedIn: 'root'
})
export class CombatManagerService implements OnDestroy {
  /**
   * @deprecated Continuing after death is always on (D3). Always reads true; writes are
   * ignored. Kept because the header and saved settings still bind it.
   */
  get is_testing_mode(): boolean { return true; }
  set is_testing_mode(_value: boolean) { /* always on */ }

  /**
   * @deprecated Use `speed`. True at 1x. Writing false selects 5x (the fastest
   * player-facing speed); writing true selects 1x.
   */
  get is_slow_test_mode(): boolean { return this._speed === 1; }
  set is_slow_test_mode(slow: boolean) { this.setSpeed(slow ? 1 : 5); }

  private _speed: CombatSpeed = 1;

  /** Game seconds per real second. Assigning clamps to 1, 2 or 5; 1000 needs setSpeed(1000, {dev: true}). */
  get speed(): CombatSpeed { return this._speed; }
  set speed(value: CombatSpeed) { this.setSpeed(value); }

  setSpeed(value: number, opts: { dev?: boolean } = {}): void {
    if (value >= 1000 && opts.dev && isDevMode()) this._speed = 1000;
    else if (value >= 5) this._speed = 5;
    else if (value >= 2) this._speed = 2;
    else this._speed = 1;
  }

  /** Item filtering is suppressed while the items tutorial walks the player through a drop. */
  private savedFilteringState = false;
  private filteringPausedForTutorialId?: string;
  private previousTutorialId: string | null = null;
  private tutorialSubscription?: Subscription;
  /** Combat halts while a tutorial is on screen. */
  tutorialActive = false;

  /** Tier and affixes rolled for the current fight. Null for boss fights. */
  currentEncounter: EncounterPlan | null = null;

  /** Rare spawn (Patch C) in the current fight, or null. */
  rareSpawn: RareSpawnKind | null = null;
  /** Set true when a Treasure Goblin escaped: the fight pays nothing and records no death. */
  goblinEscaped = false;
  /** Switch for tests and the sim; random source for the rare roll. */
  rareSpawnsEnabled = true;
  rareRandom: () => number = random;

  /** Game seconds left before the current Treasure Goblin escapes, or null. */
  get goblinSecondsLeft(): number | null {
    if (this.rareSpawn !== 'goblin' || this.phase !== 'fighting' || !this.engine) return null;
    return Math.max(0, GOBLIN_ESCAPE_SECONDS - this.engine.elapsed);
  }

  showPercents = false;
  /** External hard pause (tests, menus). Page changes no longer set this. */
  isPaused = false;
  _currentMonster: Monster = new Monster(1, "Common");
  _currentMonsterWeapon: Weapon = this.itemGeneratorService.generateItem(1, "Common", "Main Hand") as Weapon;
  recentAttacks: { damage: number, source: 'player' | 'monster', timestamp: number, wasCrit: boolean }[] = [];
  /** Ability casts and status changes from recent fights (D7), newest last, for the combat UI. */
  recentAbilityEvents: (Extract<FightEvent, { type: 'ability' | 'status' }> & { timestamp: number })[] = [];
  _rewardItem: Item | undefined;
  autoEquipRewardName: string | undefined;
  combatEnded = false;
  currentCombat: number | undefined = undefined;
  totalKills = 0;

  /** Milestone levels whose boss this character has ever beaten (lifetime; save me). */
  bossFirstClears: number[] = [];
  /** Milestone levels whose boss has been beaten this run (reset on rebirth; save me). */
  bossesClearedThisRun: number[] = [];
  /** Milestone level of the boss being fought now, or null. */
  currentBossLevel: number | null = null;
  /** The last boss clear and what it paid, for UI. */
  lastBossClear: { level: number, firstClear: boolean, payout: BossPayout } | null = null;

  phase: CombatPhase = 'idle';
  lastFightOutcome: FightOutcome | null = null;
  engine: FightEngine | null = null;

  private waitSeconds = 0;
  private fightSeq = 0;
  private settledSeq = 0;
  private gateLevel = 0;
  private gateFightIndex = 0;
  private loopHandle: ReturnType<typeof setInterval> | undefined;
  private lastTickAt = 0;
  /** Game seconds that were due but not yet simulated (see MAX_BACKLOG_REAL_SECONDS). */
  private backlogSeconds = 0;
  private haltedInAdvance = false;
  private destroyed = false;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private lastKillSaveAt = 0;
  private firstCombatTutorialFired = false;

  // Callback for saving after kills (set by AppComponent to avoid circular dependency)
  onKillCallback?: () => void;

  /** Game seconds still owed to the simulation from earlier ticks (read-only, for UI and tests). */
  get catchUpBacklogSeconds(): number {
    return this.backlogSeconds;
  }

  get combatActive(): boolean {
    return !this.combatEnded;
  }

  /** Seconds left before the next fight while recovering from a death. */
  get recoveryRemaining(): number {
    return this.phase === 'recovering' ? this.waitSeconds : 0;
  }

  /** True while the player sits on a milestone level whose boss is not yet beaten. */
  get isBossGated(): boolean {
    return isGatedLevel(this.playerManagementService.player.level, this.bossesClearedThisRun);
  }

  /** True while combat is halted (tutorial, manual loot decision, explicit pause). */
  get isHalted(): boolean {
    return this.destroyed || this.isPaused || this.tutorialActive || this.phase === 'awaitingLoot';
  }

  get playerAttacks(): {minDmg: number, maxDmg: number, attSpd: number}[] {
    return this.playerManagementService.attacks;
  }

  get monsterAttacks(): {minDmg: number, maxDmg: number, attSpd: number}[] {
    return [monsterAttackProfile(this._currentMonsterWeapon, this._currentMonster)];
  }

  /** Rested XP pool: kills pay bonus XP equal to min(base XP, pool) until it is spent. */
  restedXp = 0;
  readonly rested$ = new BehaviorSubject<number>(0);
  static readonly REST_CAP_LEVELS = 1.5;

  get restedCap(): number {
    return CombatManagerService.REST_CAP_LEVELS * xpToNextLevelFor(this.playerManagementService.player.level);
  }

  setRested(v: number): void {
    const n = typeof v === 'number' && isFinite(v) && v > 0 ? v : 0;
    this.restedXp = Math.min(n, this.restedCap);
    this.rested$.next(this.restedXp);
  }

  /** Adds to the pool (capped). Returns how much was actually gained. */
  addRested(amount: number): number {
    const before = this.restedXp;
    this.setRested(before + Math.max(0, amount));
    return this.restedXp - before;
  }

  constructor(
    private itemGeneratorService: ItemGeneratorService,
    private playerManagementService: PlayerManagementService,
    private itemFilterService: ItemFilterService,
    private relicService: RelicManagerService,
    private prestigeService: PrestigeService,
    private tutorialService: TutorialService,
    private featureUnlockService: FeatureUnlockService,
    private runHistory: RunHistoryService,
    private encounterService: EncounterService,
    private gameEvents: GameEventsService,
    private lootRouter: LootRouterService,
    private monsterSpawner: MonsterSpawnerService,
    private ngZone: NgZone
  ) {
    this.tutorialSubscription = this.tutorialService.getCurrentTutorial().subscribe(tutorial => {
      this.tutorialActive = !!tutorial;
      if (!tutorial &&
          this.previousTutorialId &&
          this.previousTutorialId === this.filteringPausedForTutorialId) {
        // Only restore filtering once the tutorial that suppressed it has finished.
        this.restoreFilteringAfterTutorial();
      }
      this.previousTutorialId = tutorial ? tutorial.id : null;
    });

    this.startLoop();
  }

  ngOnDestroy(): void {
    this.destroy();
  }

  /** Stop the loop, timers and subscriptions. Called on teardown and by tests. */
  destroy(): void {
    this.destroyed = true;
    this.stopLoop();
    this.clearAllTimeouts();
    this.tutorialSubscription?.unsubscribe();
    this.tutorialSubscription = undefined;
    this.combatEnded = true;
  }

  startLoop(): void {
    if (this.loopHandle !== undefined || this.destroyed) return;
    this.lastTickAt = Date.now();
    this.backlogSeconds = 0;
    // PERF-3: the timer runs outside the Angular zone so it does not trigger change detection by
    // itself; renderSoon() re-enters the zone at most once per animation frame.
    this.ngZone.runOutsideAngular(() => {
      this.loopHandle = setInterval(() => {
        this.tick();
        this.renderSoon();
      }, LOOP_INTERVAL_MS);
    });
  }

  private renderPending = false;

  /** Re-enter the zone (one change-detection pass) at most once per frame after a tick. */
  private renderSoon(): void {
    if (this.renderPending || this.destroyed) return;
    this.renderPending = true;
    const done = () => {
      this.renderPending = false;
      if (!this.destroyed) this.ngZone.run(() => undefined);
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(done);
    else setTimeout(done, 16);
  }

  stopLoop(): void {
    if (this.loopHandle !== undefined) {
      clearInterval(this.loopHandle);
      this.loopHandle = undefined;
    }
  }

  /** Clears the service's one-shot timers (tutorial prompts). The loop is untouched. */
  clearAllTimeouts(): void {
    this.timers.forEach(t => clearTimeout(t));
    this.timers = [];
  }

  private later(fn: () => void, ms: number): void {
    const handle = setTimeout(() => {
      this.timers = this.timers.filter(t => t !== handle);
      if (!this.destroyed) this.ngZone.run(fn);
    }, ms);
    this.timers.push(handle);
  }

  /** One loop tick: convert real elapsed time to game time and advance. */
  tick(): void {
    const now = Date.now();
    const elapsed = Math.max(0, (now - this.lastTickAt) / 1000);
    this.lastTickAt = now;
    // Time owed = carried backlog + this tick's elapsed time. One tick simulates at most
    // MAX_CATCHUP_REAL_SECONDS of it; the rest (and anything the step guard left over) waits
    // for the next tick, capped at MAX_BACKLOG_REAL_SECONDS so a long sleep cannot run forever.
    const owed = this.backlogSeconds + elapsed * this._speed;
    const budget = Math.min(owed, MAX_CATCHUP_REAL_SECONDS * this._speed);
    const unspent = this.advanceCore(budget);
    // Time that passed while halted (pause, tutorial, loot decision) is not owed.
    const carry = this.haltedInAdvance ? 0 : owed - budget + unspent;
    this.backlogSeconds = Math.min(carry, MAX_BACKLOG_REAL_SECONDS * this._speed);
  }

  /** Advance combat by `gameSeconds` of game time. Public so tests can drive it. */
  advance(gameSeconds: number): void {
    this.advanceCore(gameSeconds);
  }

  /**
   * Runs the loop and returns the game seconds it did not get to because the step guard ended
   * it. Time discarded while halted (pause, tutorial, loot decision) is not owed and returns 0.
   */
  private advanceCore(gameSeconds: number): number {
    let remaining = gameSeconds;
    this.haltedInAdvance = false;
    for (let guard = 0; guard < MAX_STEPS_PER_ADVANCE && remaining > 1e-9; guard++) {
      this.restoreFilteringIfTutorialGone();
      this.autoResolvePendingLoot();
      if (this.isHalted) { this.haltedInAdvance = true; return 0; }

      if (this.phase === 'idle') {
        this.generateMonster();
      } else if (this.phase === 'won' || this.phase === 'recovering') {
        const waited = Math.min(this.waitSeconds, remaining);
        this.waitSeconds -= waited;
        remaining -= waited;
        if (this.waitSeconds <= 1e-9) this.generateMonster();
      } else if (this.phase === 'fighting' && this.engine) {
        const engine = this.engine;
        const before = engine.elapsed;
        if (this.rareSpawn === 'goblin' && !engine.outcome && before >= GOBLIN_ESCAPE_SECONDS - 1e-9) {
          this.goblinEscaped = true;
          engine.forfeit();
          this.settle(engine.outcome!);
          continue;
        }
        const budget = this.rareSpawn === 'goblin' ? Math.min(remaining, GOBLIN_ESCAPE_SECONDS - before) : remaining;
        const events = engine.step(budget);
        remaining -= Math.max(0, engine.elapsed - before);
        this.recordEvents(events);
        if (!engine.outcome && engine.elapsed >= MAX_FIGHT_SECONDS) engine.forfeit();
        if (this.rareSpawn === 'goblin' && !engine.outcome && engine.elapsed >= GOBLIN_ESCAPE_SECONDS - 1e-9) {
          this.goblinEscaped = true;
          engine.forfeit();
        }
        if (engine.outcome) this.settle(engine.outcome);
      } else {
        return 0;
      }
    }
    return remaining > 1e-9 ? remaining : 0;
  }

  /** @deprecated Kept for old callers: ensures the loop runs and a fight exists. No heal. */
  combatStart(): void {
    this.startLoop();
    if (this.phase === 'idle') this.generateMonster();
  }

  /**
   * @deprecated Settles the current fight from the combatants' HP. The loop settles
   * fights itself; this is guarded so a fight can never pay twice.
   */
  endCombat(): void {
    const won = this._currentMonster.currentHp <= 0 && this.playerManagementService.player.currentHp > 0;
    this.engine?.forfeit();
    this.settle(won ? 'win' : 'loss');
  }

  private recordEvents(events: FightEvent[]): void {
    if (!events.length) return;
    const now = Date.now();
    for (const e of events) {
      if (e.type === 'ability' || e.type === 'status') {
        this.recentAbilityEvents.push({ ...e, timestamp: now });
        continue;
      }
      if (e.type !== 'attack') continue;
      // Legacy UI convention: `source` names the side that was hit.
      this.recentAttacks.push({
        damage: e.damage,
        source: e.source === 'player' ? 'monster' : 'player',
        wasCrit: e.crit,
        timestamp: now
      });
    }
    if (this.recentAttacks.length > RECENT_ATTACKS_KEPT) {
      this.recentAttacks = this.recentAttacks.slice(-RECENT_ATTACKS_KEPT);
    }
    if (this.recentAbilityEvents.length > RECENT_ATTACKS_KEPT) {
      this.recentAbilityEvents = this.recentAbilityEvents.slice(-RECENT_ATTACKS_KEPT);
    }
    if (this.engine) this.playerManagementService.player.currentMana = Math.floor(this.engine.mana);
  }

  /** Settle the current fight. Exactly once per fight. */
  private settle(outcome: FightOutcome): void {
    if (this.settledSeq === this.fightSeq) return;
    this.settledSeq = this.fightSeq;

    this.combatEnded = true;
    this.currentCombat = undefined;
    this.lastFightOutcome = outcome;
    this.runHistory.advanceTime(this.engine?.elapsed ?? 0);

    if (outcome === 'loss' && this.goblinEscaped) {
      // The goblin got away: no loot, no gold, no death.
      this.phase = 'won';
      this.waitSeconds = 1;
      return;
    }

    if (outcome === 'loss') {
      // D3: death pays nothing. Record it, recover, go again.
      this.encounterService.recordLoss();
      this.gameEvents.emit({ type: 'death' });
      this.phase = 'recovering';
      this.waitSeconds = this.encounterService.recoverySeconds;
      return;
    }

    this.encounterService.recordWin();
    const manual = this.payVictory();
    this.phase = manual ? 'awaitingLoot' : 'won';
    this.waitSeconds = WIN_PAUSE_SECONDS;
  }

  /** Pays a win. Returns true when the loot needs a manual decision. */
  private payVictory(): boolean {
    const pms = this.playerManagementService;
    const player = pms.player;
    const monster = this._currentMonster;
    const bossLevel = this.currentBossLevel;

    this.totalKills++;
    pms.registerMonsterKill(monster.name, monster.level);
    this.gameEvents.emit({
      type: 'kill',
      monsterLevel: monster.level,
      rarity: monster.rarity,
      tier: this.currentEncounter?.tier ?? null,
      affixes: [...(monster.affixes ?? [])],
      zoneId: zoneForLevel(monster.level).zone.id,
      isBoss: bossLevel !== null || monster.rarity === 'Boss'
    });
    this.runHistory.recordKill(player.level);
    this.saveAfterKill();

    // Beating the boss lifts the gate before this fight's XP is banked.
    if (bossLevel !== null && !this.bossesClearedThisRun.includes(bossLevel)) {
      this.bossesClearedThisRun.push(bossLevel);
    }

    const weapon = player.inventorySet.slots.get('Main Hand');
    const rawXp = victoryXp(
      monster.xpAwarded,
      monster.level,
      weapon?.level ?? player.level,
      this.relicService.totalExpBonusPercent,
      pms.getResearchExpMultiplier()
    );
    const baseXp = gatedXp(player.level, player.xp, rawXp, this.bossesClearedThisRun);
    // The rested bonus is added on top of the base grant and re-gated, so it never passes the boss gate.
    let xp = baseXp;
    if (this.restedXp > 0 && baseXp > 0) {
      const bonus = Math.min(baseXp, this.restedXp);
      xp = gatedXp(player.level, player.xp, baseXp + bonus, this.bossesClearedThisRun);
      const used = Math.max(0, xp - baseXp);
      if (used > 0) this.setRested(this.restedXp - used);
    }

    const oldLevel = player.level;
    player.addExp(xp);
    const newLevel = player.level;

    this.relicService.addExp(xp);
    this.prestigeService.addXp(1);
    if (oldLevel !== newLevel) this.onLevelUp(newLevel);

    pms.awardResearchCredits(1);
    pms.addGold(baseGold(monster.level, monster.rarity, this.currentEncounter?.lootMultiplier ?? 1)
      * (this.rareSpawn === 'goblin' ? GOBLIN_GOLD_MULTIPLIER : 1));

    if (bossLevel !== null) this.payBoss(bossLevel);

    pms.checkUnlocks();
    return this.handleLoot(bossLevel);
  }

  private payBoss(level: number): void {
    const pms = this.playerManagementService;
    const firstClear = !this.bossFirstClears.includes(level);
    if (firstClear) this.bossFirstClears.push(level);

    const payout = bossPayout(level, firstClear);
    if (payout.setTokens > 0) pms.awardSetTokens(payout.setTokens);
    for (let i = 0; i < payout.skillPoints; i++) pms.addSkillPoint();
    if (payout.gold > 0) pms.addGold(payout.gold);
    if (payout.relicMaterials > 0) this.relicService.addMaterials(payout.relicMaterials);
    this.lastBossClear = { level, firstClear, payout };
    this.gameEvents.emit({ type: 'bossClear', level, firstClear });
  }

  private onLevelUp(newLevel: number): void {
    this.gameEvents.emit({ type: 'levelUp', level: newLevel });
    try {
      this.featureUnlockService.checkAndUnlock(Math.max(newLevel, this.playerManagementService.player.peakLevel));
    } catch (e) {
      console.warn('Could not check feature unlocks:', e);
    }

    if (this.tutorialService && typeof this.tutorialService.checkAndTriggerTutorial === 'function') {
      this.tutorialService.checkAndTriggerTutorial(newLevel);
      if (newLevel === 50 && !this.playerManagementService.smithingUnlocked) {
        this.tutorialService.checkAndTriggerTutorial(newLevel, 'firstSmithingUse');
      }
      if (newLevel === 25 && !this.playerManagementService.relicsUnlocked) {
        this.tutorialService.checkAndTriggerTutorial(newLevel, 'firstRelicEquip');
      }
      if (newLevel === 200 && !this.playerManagementService.prestigeUnlocked) {
        this.tutorialService.checkAndTriggerTutorial(newLevel, 'firstPrestigeView');
      }
    }
  }

  private saveAfterKill(): void {
    if (!this.onKillCallback) return;
    const now = Date.now();
    if (now - this.lastKillSaveAt < KILL_SAVE_THROTTLE_MS) return;
    this.lastKillSaveAt = now;
    this.onKillCallback();
  }

  /**
   * Roll and route this win's loot. Returns true when the player has to decide
   * (filtering or auto-equip is off), which halts combat until they do.
   */
  private handleLoot(bossLevel: number | null): boolean {
    const manual = this.rollAndRouteLoot(bossLevel);
    // A Treasure Goblin kill pays one extra item roll (skipped if the first needs a decision).
    if (!manual && this.rareSpawn === 'goblin') return this.rollAndRouteLoot(null);
    return manual;
  }

  private rollAndRouteLoot(bossLevel: number | null): boolean {
    const player = this.playerManagementService.player;
    this._rewardItem = this.lootRouter.rollReward({
      monster: this._currentMonster,
      bossLevel,
      lootMultiplier: this.currentEncounter?.lootMultiplier ?? 1,
      mimic: this.rareSpawn === 'mimic'
    });

    if (this.totalKills === 1 && player.level <= 2 && this._rewardItem) {
      // Let the player actually see the item choice the tutorial explains.
      this.pauseFilteringForTutorial('items-and-inventory');
      this.later(() => {
        this.tutorialService.checkAndTriggerTutorial(player.level, 'firstItemEquip');
        const status = this.tutorialService.getQueueStatus();
        if (!status.current && !status.queue.includes('items-and-inventory')) {
          this.restoreFilteringAfterTutorial();
        }
      }, 500);
    }

    const reward = this._rewardItem;
    if (!reward) return false;
    if (reward.setId) this.gameEvents.emit({ type: 'setPieceGained', setId: reward.setId });
    return this.routeLoot(reward);
  }

  /** Sends a dropped item through the loot filter. Returns true when it needs a manual decision. */
  private routeLoot(reward: Item): boolean {
    return this.lootRouter.routeLoot(reward, item => { this.autoEquipRewardName = item.name; });
  }

/**
   * Filtering is paused for the item tutorial and restored when that tutorial closes. If the
   * tutorial never shows (Skip All emptied the queue, or tips were turned off), restore it here,
   * or the player's loot settings stay off and every drop waits for a click.
   */
  private filteringPausedAt = 0;

  private restoreFilteringIfTutorialGone(): void {
    const id = this.filteringPausedForTutorialId;
    if (!id) return;
    // The tutorial is queued about 500 ms after the pause; give it time to appear.
    if (Date.now() - this.filteringPausedAt < 2000) return;
    const status = this.tutorialService.getQueueStatus?.();
    if (!status) return;
    const pending = status.current === id || (status.queue ?? []).includes(id);
    if (!pending) this.restoreFilteringAfterTutorial();
  }

  /**
   * A drop held for a manual decision is resolved by the filter as soon as filtering and
   * auto-equip are both on again (e.g. after the item tutorial is skipped or the player turns
   * the settings on). Without this the held drop stopped the idle loop for good.
   */
  autoResolvePendingLoot(): void {
    if (this.phase !== 'awaitingLoot' || this.tutorialActive || !this._rewardItem) return;
    if (!this.itemFilterService.isFiltering || !this.itemFilterService.isAutoEquiping) return;
    if (this.routeLoot(this._rewardItem)) return;
    this.phase = 'won';
    this.waitSeconds = WIN_PAUSE_SECONDS;
  }

  resetCombatState(): void {
    this.recentAttacks = [];
    this._rewardItem = undefined;
    this.autoEquipRewardName = undefined;
    this.combatEnded = true;
    this.currentCombat = undefined;
    this.engine = null;
    this.phase = 'idle';
    this.settledSeq = this.fightSeq;
    this.currentBossLevel = null;
    this._currentMonster.currentHp = 0;
  }

  calculateAttack(attack: {minDmg: number, maxDmg: number, attSpd: number}, critChance: number): { damage: number; wasCrit: boolean } {
    return rollAttack(attack, critChance, this.relicService.totalCritDmgBonus);
  }

  /**
   * Build the next monster and start its fight. On a milestone level whose boss is not
   * yet beaten this run, every 4th fight (starting with the first) is the boss.
   */
  generateMonster(level: number = this.playerManagementService.player.level, rarity?: MonsterRarity): void {
    const pms = this.playerManagementService;
    const player = pms.player;

    // Any unsettled fight is abandoned without pay.
    this.fightSeq++;
    this.settledSeq = this.fightSeq - 1;

    if (player.level !== this.gateLevel) {
      this.gateLevel = player.level;
      this.gateFightIndex = 0;
    }

    let bossLevel: number | null = null;
    if (!rarity && level === player.level && isGatedLevel(player.level, this.bossesClearedThisRun)) {
      if (isBossAttempt(this.gateFightIndex)) bossLevel = player.level;
      this.gateFightIndex++;
    }
    this.currentBossLevel = bossLevel;
    this.rareSpawn = null;
    this.goblinEscaped = false;
    if (bossLevel === null && !rarity && this.rareSpawnsEnabled) this.rareSpawn = rollRareSpawn(this.rareRandom);

    const spawn = this.monsterSpawner.spawn({ level, rarity, bossLevel, rareSpawn: this.rareSpawn });
    this._currentMonster = spawn.monster;
    this._currentMonsterWeapon = spawn.weapon;
    this.currentEncounter = spawn.encounter;
    const monster = this._currentMonster;

    player.heal();
    player.healMana();
    this.recentAttacks = [];

    this.engine = new FightEngine({
      player,
      monster,
      playerAttacks: pms.attacks,
      monsterAttacks: this.monsterAttacks,
      affixes: monster.affixes,
      relicCritDmgBonus: this.relicService.totalCritDmgBonus,
      relicSpeedReduction: this.relicService.totalSpeedReduction,
      ...pms.fightAbilitySetup()
    });
    this.phase = 'fighting';
    this.combatEnded = false;
    this.currentCombat = this.fightSeq;

    if (!this.firstCombatTutorialFired && this.totalKills === 0 && player.level === 1) {
      this.firstCombatTutorialFired = true;
      this.later(() => this.tutorialService.checkAndTriggerTutorial(1, 'firstCombat'), 1000);
    }
  }

  // Random level multiplier from 0.81 to 1.20 (-19% to +20%).
  generateOffset(): number {
    return this.monsterSpawner.generateOffset();
  }

  getRarity(): MonsterRarity {
    return this.monsterSpawner.getRarity();
  }

  /** Clear per-run state (the boss gate). Called by performRebirth. */
  resetRunState(): void {
    this.bossesClearedThisRun = [];
    this.gateLevel = 0;
    this.gateFightIndex = 0;
    this.currentBossLevel = null;
  }

  /**
   * Close out the current run, reforge, and begin the next one. All rebirth paths
   * funnel through here so run history is recorded exactly once per rebirth.
   */
  performRebirth(): void {
    this.runHistory.completeRun();
    this.playerManagementService.upgradeWeapon();
    this.resetRunState();

    const weapon = this.playerManagementService.player.inventorySet.slots.get('Main Hand');
    this.runHistory.startRun(
      this.playerManagementService.player.level,
      this.playerManagementService.currentDps,
      weapon?.tierLabel ?? 'Unknown'
    );
    // The reforge swaps the Player object, so drop the old fight and begin the next run's first one.
    this.resetCombatState();
    this.generateMonster();
  }

  /** Suppress item filtering for the duration of `tutorialId`. */
  pauseFilteringForTutorial(tutorialId: string): void {
    if (this.filteringPausedForTutorialId) return;
    this.savedFilteringState = this.itemFilterService.isFiltering;
    this.filteringPausedForTutorialId = tutorialId;
    this.filteringPausedAt = Date.now();
    this.itemFilterService.setFiltering(false);
  }

  /** Put item filtering back the way the player had it before the tutorial. */
  restoreFilteringAfterTutorial(): void {
    if (!this.filteringPausedForTutorialId) return;
    this.itemFilterService.setFiltering(this.savedFilteringState);
    this.filteringPausedForTutorialId = undefined;
  }
}
