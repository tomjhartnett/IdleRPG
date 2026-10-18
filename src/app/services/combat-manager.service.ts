import {Injectable, OnDestroy, isDevMode} from '@angular/core';
import {PlayerManagementService} from "./player-management.service";
import {ItemGeneratorService} from "./item-generator.service";
import {Monster} from "../models/entity.model";
import {Item, Weapon, weaponBeats} from "../models/item.model";
import {ItemFilterService} from "./item-filter.service";
import {RelicManagerService} from "./relic-manager.service";
import {PrestigeService} from "./prestige.service";
import {getMilestoneBoss} from "../models/milestone-boss.model";
import {canDropSetItem, getSetForDrop, getSlotForSetDrop} from "../models/set-drop.model";
import {addOrUpgradeSetItem} from "../models/set-vault.model";
import {ITEM_SETS} from "../models/item-set.model";
import {TutorialService} from "./tutorial.service";
import {FeatureUnlockService} from "./feature-unlock.service";
import {BehaviorSubject, Subscription} from "rxjs";
import {rollAttack, withSeededRandom } from "../utils/combat-math";
import {RunHistoryService} from "./run-history.service";
import {EncounterService} from "./encounter.service";
import {EncounterPlan} from "../models/encounter.model";
import {FightEngine, FightEvent, FightOutcome, MAX_FIGHT_SECONDS, attacksDps, monsterAttackProfile} from "../engine/fight-engine";
import {GameEventsService, LootOutcome} from "./game-events.service";
import {GOBLIN_ESCAPE_SECONDS, GOBLIN_GOLD_MULTIPLIER, MIMIC_LOOT_LEVEL_BONUS, RARE_SPAWN_NAMES, RareSpawnKind, addCorruptionAffixes, corruptionLootMultiplier, rollRareSpawn, zoneForLevel} from "../engine/zones";
import {ALL_AFFIX_IDS} from "../models/monster-affix.model";
import {
  xpToNextLevelFor, BossPayout, WIN_PAUSE_SECONDS, baseGold, bossPayout, gatedXp, isBossAttempt, isGatedLevel, lootLevel, victoryXp
} from "../engine/rewards";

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
  rareRandom: () => number = Math.random;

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
    private gameEvents: GameEventsService = new GameEventsService()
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
    this.loopHandle = setInterval(() => this.tick(), LOOP_INTERVAL_MS);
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
      if (!this.destroyed) fn();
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
    const pms = this.playerManagementService;
    const player = pms.player;
    const mainHand = player.inventorySet.slots.get('Main Hand') as Weapon | undefined;
    // Guaranteed weapon drop once the player reaches twice the weapon's item level.
    const slot = mainHand && player.level >= mainHand.level * 2 ? 'Main Hand' : undefined;
    const avoidWeapon = !!mainHand && mainHand.level >= player.level;
    const mimic = this.rareSpawn === 'mimic';
    const baseMin = this.itemGeneratorService.getMinDropRarity(this._currentMonster.rarity);
    const minDropRarity = mimic && ["Common", "Uncommon"].includes(baseMin) ? "Rare" : baseMin;

    // Set pieces drop from milestone bosses, at the boss's level.
    const setItem = bossLevel !== null ? this.rollSetDrop(bossLevel) : undefined;
    this._rewardItem = setItem ?? this.itemGeneratorService.generateItem(
      lootLevel(this._currentMonster.level, player.level, this.currentEncounter?.lootMultiplier ?? 1) + (mimic ? MIMIC_LOOT_LEVEL_BONUS : 0),
      "Random",
      slot,
      avoidWeapon,
      minDropRarity
    );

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
    const pms = this.playerManagementService;
    const player = pms.player;
    const mainHand = player.inventorySet.slots.get('Main Hand') as Weapon | undefined;
    if (!this.itemFilterService.isFiltering) { this.emitLoot(reward, 'pending'); return true; }

    // Set items are never discarded.
    if (reward.setId) {
      addOrUpgradeSetItem(pms.setVault, reward);
      pms.updateAllBonuses();
      this.emitLoot(reward, 'vaulted');
      return false;
    }

    if (this.itemFilterService.autoUpgradeSetItems && this.absorbIntoVault(reward)) {
      this.emitLoot(reward, 'absorbed');
      return false;
    }

    if (this.itemFilterService.autoUpgradeSetItems) {
      const target = this.itemFilterService.canUpgradeSetItem(reward, player.inventorySet.slots);
      if (target) {
        this.itemFilterService.upgradeSetItem(target, reward);
        this.emitLoot(reward, 'absorbed');
        return false;
      }
    }

    if (!this.itemFilterService.isAutoEquiping) { this.emitLoot(reward, 'pending'); return true; }

    const oldItem = player.inventorySet.slots.get(reward.slot);
    // Score the drop at the current item's smithing level so the comparison is like for like;
    // equip() then carries that +N to the drop.
    const ownReinforce = reward.reinforceLevel;
    if (oldItem) reward.reinforceLevel = oldItem.reinforceLevel || 0;
    this.itemFilterService.scoreItem(reward);
    reward.reinforceLevel = ownReinforce;
    if (oldItem) this.itemFilterService.scoreItem(oldItem);

    // An equipped set piece is never auto-replaced by an ordinary drop: its score ignores the
    // set bonus, so a slightly better roll would silently break the set. Higher-level drops
    // already upgrade the piece through the vault above; swapping sets is the player's call.
    if (oldItem?.setId) {
      this.emitLoot(reward, 'discarded');
      return false;
    }

    if (reward.slot === 'Main Hand' && reward instanceof Weapon && mainHand) {
      // Main hand uses a DPS ratio rule rather than the weight score.
      const order = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"];
      const ratio = order.indexOf(reward.rarity) < order.indexOf(mainHand.rarity) ? 1 : 1.5;
      const newDps = parseFloat(reward.DPS);
      const oldDps = parseFloat(mainHand.DPS);
      // Judged on base strength (at the current weapon's stars and smithing).
      if (weaponBeats(reward, mainHand as Weapon, ratio)) {
        this.equip(reward);
        this.emitLoot(reward, 'equipped', newDps - oldDps);
      } else if (newDps > oldDps) {
        // RWD-3 / Q-7 (a): a real but sub-threshold main-hand upgrade is the player's call, not "Discarded: worse".
        this.emitLoot(reward, 'pending', newDps - oldDps);
        return true;
      } else {
        this.emitLoot(reward, 'discarded', newDps - oldDps);
      }
      return false;
    }

    const delta = oldItem ? reward.lastUpdatedWeight - oldItem.lastUpdatedWeight : undefined;
    if (!oldItem || oldItem.lastUpdatedWeight <= reward.lastUpdatedWeight) {
      this.equip(reward);
      this.emitLoot(reward, 'equipped', delta);
    } else {
      this.emitLoot(reward, 'discarded', delta);
    }
    return false;
  }

  private emitLoot(item: Item, outcome: LootOutcome, upgradeDelta?: number): void {
    const e: any = {
      type: 'loot',
      item: { name: item.name, rarity: item.rarity, level: item.level, slot: item.slot, setId: item.setId, iconPath: item.imagePath },
      outcome
    };
    if (upgradeDelta !== undefined && isFinite(upgradeDelta)) e.upgradeDelta = upgradeDelta;
    this.gameEvents.emit(e);
  }

  private equip(item: Item): void {
    // Auto-equip carries the replaced piece's smithing (+N) to the new one (owner Q-23 (a)).
    const previous = this.playerManagementService.player.inventorySet.slots.get(item.slot);
    if (previous) item.reinforceLevel = previous.reinforceLevel || 0;
    this.autoEquipRewardName = item.name;
    this.playerManagementService.player.inventorySet.addItem(item);
    this.playerManagementService.updateAllBonuses();
  }

  private rollSetDrop(bossLevel: number): Item | undefined {
    const vault = this.playerManagementService.setVault;
    const vaultedSetIds = Object.keys(vault.sets);
    const allSetsComplete = vaultedSetIds.length >= ITEM_SETS.length &&
      vaultedSetIds.every(setId => {
        const set = ITEM_SETS.find(s => s.id === setId);
        return set && set.slots.every(s => vault.sets[setId] && vault.sets[setId][s]);
      });

    if (allSetsComplete) {
      const set = ITEM_SETS[Math.floor(Math.random() * ITEM_SETS.length)];
      const slot = set.slots[Math.floor(Math.random() * set.slots.length)];
      return this.itemGeneratorService.generateSetItem(bossLevel + 10, set.id, set.name, slot, set.tier);
    }

    if (!canDropSetItem(bossLevel, vaultedSetIds.length).canDrop) return undefined;
    const set = getSetForDrop(bossLevel, undefined, vaultedSetIds);
    if (!set) return undefined;
    const owned = vault.sets[set.id] ? Object.keys(vault.sets[set.id]) : [];
    const item = this.itemGeneratorService.generateSetItem(bossLevel, set.id, set.name, getSlotForSetDrop(set, owned), set.tier);
    this.tutorialService.checkAndTriggerTutorial(bossLevel, 'firstSetItem');
    return item;
  }

  /** A higher-level drop regenerates a vaulted set piece for that slot. */
  private absorbIntoVault(reward: Item): boolean {
    const pms = this.playerManagementService;
    const vault = pms.setVault;
    // Prefer the set that is equipped in this slot, so the piece you wear is the one upgraded.
    const equippedSetId = pms.player.inventorySet.slots.get(reward.slot)?.setId;
    const setIds = Object.keys(vault.sets).sort((a, b) => (b === equippedSetId ? 1 : 0) - (a === equippedSetId ? 1 : 0));
    for (const setId of setIds) {
      const vaultItem = vault.sets[setId][reward.slot];
      if (!vaultItem || !vaultItem.setId || !vaultItem.setName || reward.level <= vaultItem.level) continue;

      const newLevel = Math.floor(reward.level);
      // The piece moves up in level but stays the same piece: its smithing, Ancient frame and name stay.
      const rescaled = this.itemGeneratorService.generateSetItem(
        newLevel, vaultItem.setId, vaultItem.setName, vaultItem.slot, 'Mythic');
      rescaled.reinforceLevel = vaultItem.reinforceLevel ?? 0;
      rescaled.ancient = !!vaultItem.ancient;
      rescaled.name = vaultItem.name;
      vault.sets[setId][reward.slot] = rescaled;

      const equipped = pms.player.inventorySet.slots.get(reward.slot);
      if (equipped && equipped.setId === setId && equipped.slot === vaultItem.slot && equipped.setName) {
        const upgraded = this.itemGeneratorService.generateSetItem(newLevel, setId, equipped.setName, reward.slot, 'Mythic');
        upgraded.reinforceLevel = equipped.reinforceLevel ?? 0;
        upgraded.ancient = !!equipped.ancient;
        upgraded.name = equipped.name;
        pms.player.inventorySet.slots.set(reward.slot, upgraded);
        pms.player.inventorySet.updateObservable.next(true);
      }
      return true;
    }
    return false;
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

  /** Seed for a gate boss: fixed for this run (completed-run count) and this gate level. */
  private bossSeed(gateLevel: number): number {
    const run = this.runHistory.getHistoryValue().length;
    const key = `${run}|${gateLevel}|${this.playerManagementService.player.classId}`;
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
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
  generateMonster(level: number = this.playerManagementService.player.level, rarity?: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Boss"): void {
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

    if (bossLevel !== null) {
      // A gate boss is the same fight on every attempt this run (same name, stats and weapon),
      // so the player and the wall advisor face one known opponent rather than a fresh roll.
      const gate = bossLevel;
      withSeededRandom(this.bossSeed(gate), () => {
        this._currentMonster = new Monster(gate, "Boss");
        this._currentMonster.name = getMilestoneBoss(gate)?.name ?? this._currentMonster.name;
        this._currentMonsterWeapon = this.itemGeneratorService.generateItem(
          gate, undefined, "Main Hand", false, "Mythic"
        ) as Weapon;
      });
    } else {
      this._currentMonster = new Monster(level * this.generateOffset(), rarity ?? this.getRarity());
    }
    const monster = this._currentMonster;

    // Generate the weapon first so the danger estimate uses this monster's weapon.
    if (bossLevel === null) {
      this._currentMonsterWeapon = this.itemGeneratorService.generateItem(
        monster.level, undefined, "Main Hand", false, monster.rarity === "Boss" ? "Mythic" : monster.rarity
      ) as Weapon;
    }

    if (monster.rarity !== "Boss") {
      this.currentEncounter = this.encounterService.planNext({
        playerDps: pms.currentDps,
        playerEhp: player.EHP,
        baseMonsterHp: monster.maxHp,
        baseMonsterDps: attacksDps(this.monsterAttacks)
      });
      monster.maxHpOverride = Math.max(1, Math.round(monster.maxHp * this.currentEncounter.hpMultiplier));
      monster.currentHp = monster.maxHp;
      monster.damageScale *= this.currentEncounter.damageMultiplier;
      monster.affixes = this.currentEncounter.affixes;
      this.applyCorruption(monster.level);
      this.applyRareSpawn(monster);
    } else {
      this.currentEncounter = null;
    }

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

  /** Corrupted zones (Patch E): extra guaranteed affixes and a loot multiplier step per Corruption tier. */
  private applyCorruption(level: number): void {
    const plan = this.currentEncounter;
    if (!plan) return;
    const tier = zoneForLevel(level).cycle;
    if (tier <= 0) return;
    plan.affixes = addCorruptionAffixes(plan.affixes, tier, ALL_AFFIX_IDS);
    plan.lootMultiplier *= corruptionLootMultiplier(tier);
    this._currentMonster.affixes = plan.affixes;
  }

  /** Turn the current monster into the rolled rare spawn (Patch C). */
  private applyRareSpawn(monster: Monster): void {
    const plan = this.currentEncounter;
    if (!this.rareSpawn || !plan) return;
    monster.name = RARE_SPAWN_NAMES[this.rareSpawn];
    if (this.rareSpawn === 'goblin') {
      monster.maxHpOverride = Math.max(1, Math.round(monster.maxHp * 0.15));
      monster.currentHp = monster.maxHp;
      monster.damageScale *= 0.25;
      monster.affixes = plan.affixes = [];
    } else {
      monster.maxHpOverride = Math.max(1, Math.round(monster.maxHp * 1.6));
      monster.currentHp = monster.maxHp;
      monster.damageScale *= 1.3;
    }
  }

  // Random level multiplier from 0.81 to 1.20 (-19% to +20%).
  generateOffset(): number {
    return (1 + ((Math.floor(Math.random() * 40) - 19)/100));
  }

  getRarity(): "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Boss" {
    const rand = Math.floor(Math.random() * 100) + 1;
    if(rand > 99) {
      return "Boss";
    } else if(rand > 97) {
      return "Legendary";
    } else if(rand > 90) {
      return "Epic";
    } else if(rand > 75) {
      return "Rare";
    } else if(rand > 50) {
      return "Uncommon"
    } else {
      return "Common"
    }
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
