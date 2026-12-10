/**
 * Headless, deterministic balance simulation.
 *
 * Design notes
 * ------------
 * This runs the REAL game objects - Player, Monster, InventorySet, the real item
 * generator, relic/prestige/research services and the real reward pipeline - rather
 * than a parallel model of them. The only thing it replaces is the *scheduler*:
 * CombatManagerService drives fights with chained setTimeout calls, which cannot run
 * faster than wall-clock and cannot run in CI. Here the same attack intervals are
 * resolved by an event queue, so a 100-level run takes milliseconds.
 *
 * Determinism comes from withSeededRandom(), which swaps the global Math.random for
 * a seeded stream during the run. The game reads Math.random from several models and
 * services; seeding the global makes all of them reproducible without threading an
 * RNG argument through the whole codebase.
 *
 * Damage resolution goes through the shared rollAttack() in utils/combat-math.ts,
 * which CombatManagerService also uses - so the two cannot silently diverge.
 */

import { Player, Monster } from '../models/entity.model';
import { InventorySet } from '../models/inventory-set.model';
import { Item, Weapon, weaponBeats } from '../models/item.model';
import { PlayerManagementService } from '../services/player-management.service';
import { ItemGeneratorService } from '../services/item-generator.service';
import { ItemFilterService, Stat } from '../services/item-filter.service';
import { RelicManagerService } from '../services/relic-manager.service';
import { PrestigeService } from '../services/prestige.service';
import { FeatureUnlockService } from '../services/feature-unlock.service';
import { TutorialService } from '../services/tutorial.service';
import { withSeededRandom } from '../utils/combat-math';
import { random } from '../utils/rng';
import { getMilestoneBoss } from '../models/milestone-boss.model';
import { FightEngine, MAX_FIGHT_SECONDS, attacksDps, monsterAttackProfile } from '../engine/fight-engine';
import {
  WIN_PAUSE_SECONDS, baseGold, bossPayout, gatedXp, isBossAttempt, isGatedLevel, lootLevel, victoryXp
} from '../engine/rewards';
import { reinforceCost } from '../engine/economy';
import { addOrUpgradeSetItem } from '../models/set-vault.model';
import { canDropSetItem, getSetForDrop, getSlotForSetDrop } from '../models/set-drop.model';
import { SimConfig, SimResult, SimSample, DEFAULT_SIM_CONFIG, SimClass } from './sim-types';
import {
  EncounterPlan,
  planEncounter,
  buildPlan,
  rollTier,
  rollAffixes,
  allowedTiersAfterDeaths,
  ENCOUNTER_TIERS,
  TIER_ORDER
} from '../models/encounter.model';


/**
 * How many consecutive losses count as a stalled run worth reforging out of.
 * Matches the point at which the encounter generator has already dropped the player
 * to its safest tier.
 */
export const REBIRTH_AFTER_DEATHS = 6;

/**
 * Smithing spend order. 'spread' (old) reinforces the equipped item with the fewest +N, spreading gold over
 * every slot. 'weapon-first' puts gold into the Main Hand until it reaches +WEAPON_FIRST_TARGET, then
 * falls back to spread over the set pieces. Select per run with config.smithPolicy.
 */
export type SmithPolicy = 'spread' | 'weapon-first';
export const WEAPON_FIRST_TARGET = 10;
/** Default policy when a config sets none; late-game.spec picks another via LATE_POLICY (karma --late-policy). */
export const DEFAULT_SMITH_POLICY: SmithPolicy = 'spread';

export function pickSmithTarget(
  slots: { forEach(cb: (item: any) => void): void; get(key: any): any },
  policy: SmithPolicy
): { item: Item; level: number } | null {
  const lvl = (i: Item) => (i as any).reinforceLevel ?? 0;
  if (policy === 'weapon-first') {
    const w = slots.get('Main Hand') as Item | undefined;
    if (w && lvl(w) < WEAPON_FIRST_TARGET) return { item: w, level: lvl(w) };
  }
  let best: Item | undefined;
  let lowest = Infinity;
  slots.forEach((item: Item | undefined) => {
    if (!item) return;
    if (lvl(item) < lowest) { lowest = lvl(item); best = item; }
  });
  return best ? { item: best, level: lowest } : null;
}

/** Smithing unlock level, read from the real service so the sim cannot drift from the game. */
const SMITHING_LEVEL = new FeatureUnlockService().getUnlockLevel('smithing');


export class SimulationEngine {
  private relicService!: RelicManagerService;
  private itemGenerator!: ItemGeneratorService;
  private itemFilter!: ItemFilterService;
  private prestige!: PrestigeService;
  private tutorial!: TutorialService;
  private players!: PlayerManagementService;

  private config!: SimConfig & { smithPolicy?: SmithPolicy };

  // Counters
  private fights = 0;
  private wins = 0;
  private deaths = 0;
  private rebirths = 0;
  private simTimeMs = 0;
  private goldEarned = 0;
  private goldSpent = 0;
  private researchEarned = 0;
  private setPieces = 0;
  private milestoneKills = 0;
  private reinforcements = 0;
  private firstReinforceLevel: number | null = null;
  private firstResearchLevel: number | null = null;
  private firstSkillSpendLevel: number | null = null;
  private highestLevel = 1;
  private lootByRarity: Record<string, number> = {};
  private samples: SimSample[] = [];
  private warnings: string[] = [];
  /** Levels at which a rebirth fired, used to detect thrash. */
  private rebirthLevels: number[] = [];
  private fightsByTier: Record<string, number> = {};
  private lossesByTier: Record<string, number> = {};
  private lootValueEarned = 0;
  private consecutiveDeaths = 0;
  private currentPlan: EncounterPlan | null = null;
  private currentWeaponTier = 'Common';
  private bossesClearedThisRun: number[] = [];
  private bossFirstClears: number[] = [];
  private currentBossLevel: number | null = null;
  private gateLevel = 0;
  private gateFightIndex = 0;
  private fightsAtLevel: Record<number, number> = {};
  private winsAtLevel: Record<number, number> = {};
  private levelFights = 0;
  private stalledAt: number | null = null;
  /** Fight index at which the current run (since the last reforge) started. */
  private runStartFight = 0;
  /** Fights per finished run (one entry per reforge). */
  private runFights: number[] = [];
  /** Main hand (tier label and level) going into each reforge. */
  private rebirthWeapons: string[] = [];
  /** Per run: fights into the run when each level was first reached. */
  private runLevelFights: Array<Record<number, number>> = [{}];

  /**
   * Run a simulation. Pure with respect to global state: Math.random is restored
   * on the way out, and no Angular injector or DOM is touched.
   */
  run(overrides: Partial<SimConfig> & { smithPolicy?: SmithPolicy } = {}): SimResult {
    this.config = { ...DEFAULT_SIM_CONFIG, ...overrides };
    const startedAt = Date.now();

    withSeededRandom(this.config.seed, () => {
      this.bootstrap();
      this.loop();
    });

    return this.buildResult(Date.now() - startedAt);
  }

  // ---------------------------------------------------------------- setup

  private bootstrap(): void {
    this.fights = 0;
    this.wins = 0;
    this.deaths = 0;
    this.rebirths = 0;
    this.simTimeMs = 0;
    this.goldEarned = 0;
    this.goldSpent = 0;
    this.researchEarned = 0;
    this.setPieces = 0;
    this.milestoneKills = 0;
    this.reinforcements = 0;
    this.firstReinforceLevel = null;
    this.firstResearchLevel = null;
    this.firstSkillSpendLevel = null;
    this.highestLevel = 1;
    this.lootByRarity = {};
    this.samples = [];
    this.warnings = [];
    this.rebirthLevels = [];
    this.fightsByTier = {};
    this.lossesByTier = {};
    this.lootValueEarned = 0;
    this.consecutiveDeaths = 0;
    this.currentPlan = null;
    this.bossesClearedThisRun = [];
    this.bossFirstClears = [];
    this.currentBossLevel = null;
    this.gateLevel = 0;
    this.gateFightIndex = 0;
    this.fightsAtLevel = {};
    this.winsAtLevel = {};
    this.levelFights = 0;
    this.stalledAt = null;
    this.runStartFight = 0;
    this.runFights = [];
    this.rebirthWeapons = [];
    this.runLevelFights = [{}];

    this.relicService = new RelicManagerService();
    this.itemGenerator = new ItemGeneratorService(this.relicService);
    this.itemFilter = new ItemFilterService();
    this.prestige = new PrestigeService();
    this.tutorial = new TutorialService();
    this.players = new PlayerManagementService(
      this.itemGenerator,
      this.relicService,
      this.tutorial
    );

    // ItemFilterService loads saved weights and settings from localStorage in its
    // constructor. Reset every field the sim reads, so a run never depends on what
    // other code (or an earlier spec) left in storage. Assign fields directly:
    // setWeights() would write to localStorage.
    this.itemFilter._weights = Object.values(Stat).map(stat => ({ stat, weight: 1 }));
    this.itemFilter.setAutoUpgradeSetItems(true);
    this.itemFilter.setFiltering(true);
    this.itemFilter.setAutoEquip(this.config.autoEquip);

    this.players.player = this.createPlayer(this.config.playerClass);
    this.players.selectClass(this.config.playerClass);
    this.players.gold = 0;
  }

  /** Build a starting player. The class is applied by selectClass in setup (D7). */
  private createPlayer(playerClass: SimClass): Player {
    const rank = this.config.startReforgeRank;
    // Level (rank+1)*10: the starter is not over the reforge cap (floor(level/10)) and has room for one more star.
    const starter = this.itemGenerator.generateItem(rank > 0 ? (rank + 1) * 10 : 3, rank > 0 ? 'Mythic' : 'Epic', 'Main Hand');
    starter.reforgeRank = rank;
    const player = new Player(new InventorySet([starter]), 1);
    player.heal();
    player.healMana();
    return player;
  }

  // ---------------------------------------------------------------- main loop

  private loop(): void {
    while (
      this.fights < this.config.maxFights &&
      this.players.player.level < this.config.targetLevel
    ) {
      const levelBefore = this.players.player.level;
      const monster = this.spawnMonster();
      const playerWon = this.resolveFight(monster);
      this.fights++;
      this.fightsAtLevel[levelBefore] = (this.fightsAtLevel[levelBefore] ?? 0) + 1;
      if (playerWon) this.winsAtLevel[levelBefore] = (this.winsAtLevel[levelBefore] ?? 0) + 1;

      if (playerWon) {
        this.wins++;
        this.consecutiveDeaths = 0;
        this.lootValueEarned += this.currentPlan?.lootMultiplier ?? 1;
        this.awardKill(monster);
        this.simTimeMs += WIN_PAUSE_SECONDS * 1000;
      } else {
        this.deaths++;
        this.consecutiveDeaths++;

        if (this.currentPlan) {
          const tier = this.currentPlan.tier;
          this.lossesByTier[tier] = (this.lossesByTier[tier] ?? 0) + 1;
        }

        // A loss costs time and yields nothing. It never destroys progress.
        this.simTimeMs += this.config.recoverySeconds * 1000;
        if (!this.config.autoMode) {
          this.warnings.push(
            `Run ended at level ${this.players.player.level}: died with autoMode off.`
          );
          break;
        }
        // Auto mode heals and continues, rebirthing if the weapon is eligible.
        this.players.player.heal();
        this.players.player.healMana();
        this.maybeRebirth();
      }

      this.highestLevel = Math.max(this.highestLevel, this.players.player.level);
      const runLevels = this.runLevelFights[this.runLevelFights.length - 1];
      for (let l = levelBefore + 1; l <= this.players.player.level; l++) {
        if (runLevels[l] === undefined) runLevels[l] = this.fights - this.runStartFight;
      }
      this.levelFights = this.players.player.level === levelBefore ? this.levelFights + 1 : 0;
      if (this.config.stallFights > 0 && this.levelFights >= this.config.stallFights) {
        // No level in `stallFights` fights: the run has hit its wall.
        if (this.config.autoMode && this.config.rebirth && this.players.canUpgradeWeapon) {
          this.doRebirth();
          this.levelFights = 0;
          if (this.config.maxRebirths > 0 && this.rebirths >= this.config.maxRebirths) break;
        } else {
          this.stalledAt = this.players.player.level;
          break;
        }
      }

      if (this.config.spendResearch && this.players.researchUnlocked) this.spendResearchCredits();
      if (this.config.spendSmithing && this.players.smithingUnlocked) this.spendGoldOnSmithing();

      this.maybeSample();
    }
  }

  /** Same gate and encounter rules as CombatManagerService.generateMonster. */
  private spawnMonster(): Monster {
    const level = this.players.player.level;
    if (level !== this.gateLevel) {
      this.gateLevel = level;
      this.gateFightIndex = 0;
    }

    let bossLevel: number | null = null;
    if (isGatedLevel(level, this.bossesClearedThisRun)) {
      if (isBossAttempt(this.gateFightIndex)) bossLevel = level;
      this.gateFightIndex++;
    }
    this.currentBossLevel = bossLevel;

    if (bossLevel !== null) {
      const boss = new Monster(bossLevel, 'Boss');
      boss.name = getMilestoneBoss(bossLevel)?.name ?? boss.name;
      this.currentPlan = null;
      return boss;
    }

    const monster = new Monster(level, this.rollMonsterRarity());
    this.currentPlan = this.planEncounterFor(monster);
    monster.affixes = this.currentPlan.affixes;
    monster.maxHpOverride = Math.max(1, Math.round(monster.maxHp * this.currentPlan.hpMultiplier));
    monster.currentHp = monster.maxHp;
    monster.damageScale *= this.currentPlan.damageMultiplier;

    const tier = this.currentPlan.tier;
    this.fightsByTier[tier] = (this.fightsByTier[tier] ?? 0) + 1;

    return monster;
  }

  /**
   * Roll an encounter for this monster, honouring the risk policy and the
   * death-streak fallback that stops a stuck build grinding an unwinnable fight.
   */
  private planEncounterFor(monster: Monster): EncounterPlan {
    const player = this.players.player;
    this.monsterWeapon = this.itemGenerator.generateItem(monster.level, 'Common', 'Main Hand') as Weapon;
    const stats = {
      playerDps: this.currentDps(),
      playerEhp: player.EHP,
      baseMonsterHp: monster.maxHp,
      baseMonsterDps: attacksDps([monsterAttackProfile(this.monsterWeapon, monster)])
    };

    const allowed = allowedTiersAfterDeaths(this.consecutiveDeaths);
    if (allowed.length === TIER_ORDER.length) {
      return planEncounter(this.config.riskPolicy, random, stats);
    }
    const tier = rollTier(this.config.riskPolicy, random, allowed);
    return buildPlan(tier, rollAffixes(ENCOUNTER_TIERS[tier].affixCount, random), stats, this.config.riskPolicy);
  }

  private monsterWeapon: Weapon | null = null;

  private rollMonsterRarity(): 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' {
    const roll = random();
    if (roll < 0.60) return 'Common';
    if (roll < 0.85) return 'Uncommon';
    if (roll < 0.95) return 'Rare';
    if (roll < 0.99) return 'Epic';
    return 'Legendary';
  }

  /** Resolve a fight with the shared FightEngine, exactly as the live game does. */
  private resolveFight(monster: Monster): boolean {
    if (this.players.skillsUnlocked) {
      const before = this.players.player.skillPoints;
      this.players.autoSpendSkillPoints();
      if (this.players.player.skillPoints < before) this.firstSkillSpendLevel ??= this.players.player.level;
    }
    const player = this.players.player;
    player.heal();
    player.healMana();

    // Bosses have no plan, so they arm themselves here (Mythic, like the live game).
    const weapon = this.currentBossLevel !== null || !this.monsterWeapon
      ? this.itemGenerator.generateItem(monster.level, 'Common', 'Main Hand', false, 'Mythic') as Weapon
      : this.monsterWeapon;
    this.monsterWeapon = null;

    const engine = new FightEngine({
      player,
      monster,
      playerAttacks: this.players.attacks,
      monsterAttacks: [monsterAttackProfile(weapon, monster)],
      affixes: monster.affixes,
      relicCritDmgBonus: this.players.relicsUnlocked ? this.relicService.totalCritDmgBonus : 0,
      relicSpeedReduction: this.players.relicsUnlocked ? this.relicService.totalSpeedReduction : 0,
      ...this.players.fightAbilitySetup(),
      ...(this.config.skills ? {} : { abilities: [] })
    });
    engine.runToEnd(MAX_FIGHT_SECONDS);

    if (engine.timedOut) {
      this.warnings.push(
        `Fight at level ${player.level} hit the time limit - neither side could kill the other.`
      );
    }

    this.simTimeMs += engine.elapsed * 1000;
    return engine.outcome === 'win';
  }

  // ---------------------------------------------------------------- rewards

  /** Mirrors CombatManagerService.payVictory() using the shared reward functions. */
  private awardKill(monster: Monster): void {
    const player = this.players.player;
    const bossLevel = this.currentBossLevel;

    const goldBefore = this.players.gold;
    this.players.registerMonsterKill(monster.name, monster.level);

    if (bossLevel !== null && !this.bossesClearedThisRun.includes(bossLevel)) {
      this.bossesClearedThisRun.push(bossLevel);
    }

    const mainHand = player.inventorySet.slots.get('Main Hand') as Weapon;
    const rawXp = victoryXp(
      monster.xpAwarded,
      monster.level,
      mainHand?.level ?? player.level,
      this.players.relicsUnlocked ? this.relicService.totalExpBonusPercent : 0,
      this.players.getResearchExpMultiplier()
    );
    const xp = gatedXp(player.level, player.xp, rawXp, this.bossesClearedThisRun);

    player.addExp(xp);
    if (this.players.relicsUnlocked) this.relicService.addExp(xp);
    this.prestige.addXp(1);

    this.players.awardResearchCredits(1);
    this.researchEarned += 1;
    this.players.addGold(baseGold(monster.level, monster.rarity, this.currentPlan?.lootMultiplier ?? 1));

    if (bossLevel !== null) {
      this.milestoneKills++;
      const firstClear = !this.bossFirstClears.includes(bossLevel);
      if (firstClear) this.bossFirstClears.push(bossLevel);
      const payout = bossPayout(bossLevel, firstClear);
      if (payout.setTokens > 0) this.players.awardSetTokens(payout.setTokens);
      for (let i = 0; i < payout.skillPoints; i++) this.players.addSkillPoint();
      if (payout.gold > 0) this.players.addGold(payout.gold);
    }
    this.goldEarned += Math.max(0, this.players.gold - goldBefore);

    this.players.checkUnlocks();
    this.handleLoot(monster, bossLevel);
  }

  private handleLoot(monster: Monster, bossLevel: number | null): void {
    const player = this.players.player;
    const mainHand = player.inventorySet.slots.get('Main Hand') as Weapon;

    let reward: Item | undefined;

    // Milestone bosses can drop a set piece, at the boss's level.
    if (bossLevel !== null) {
      const vault = this.players.setVault;
      const vaultedSetIds = Object.keys(vault.sets);
      const dropInfo = canDropSetItem(bossLevel, vaultedSetIds.length);
      if (dropInfo.canDrop) {
        const setToDrop = getSetForDrop(bossLevel, undefined, vaultedSetIds);
        if (setToDrop) {
          const ownedSlots = vault.sets[setToDrop.id] ? Object.keys(vault.sets[setToDrop.id]) : [];
          const slot = getSlotForSetDrop(setToDrop, ownedSlots);
          reward = this.itemGenerator.generateSetItem(
            bossLevel,
            setToDrop.id,
            setToDrop.name,
            slot,
            setToDrop.tier
          );
          this.setPieces++;
        }
      }
    }

    if (!reward) {
      // Guaranteed weapon drop once the player reaches twice the weapon's item level.
      const slot = mainHand && player.level >= mainHand.level * 2 ? 'Main Hand' : undefined;
      const avoidWeapon = !!mainHand && mainHand.level >= player.level;
      const minDropRarity = this.itemGenerator.getMinDropRarity(monster.rarity);
      // Harder encounters roll loot as though the monster were higher level, matching
      // CombatManagerService so the simulation predicts the real reward curve.
      const lootMultiplier = this.currentPlan?.lootMultiplier ?? 1;
      reward = this.itemGenerator.generateItem(
        lootLevel(monster.level, player.level, lootMultiplier),
        'Random',
        slot,
        avoidWeapon,
        minDropRarity
      );
    }

    if (!reward) return;
    this.lootByRarity[reward.rarity] = (this.lootByRarity[reward.rarity] ?? 0) + 1;

    // Set items always go to the vault, never discarded.
    if (reward.setId) {
      addOrUpgradeSetItem(this.players.setVault, reward);
      this.players.updateAllBonuses();
      return;
    }

    if (!this.config.autoEquip) return;

    const oldItem = player.inventorySet.slots.get(reward.slot);
    // Score the drop at the current item's smithing level (base strength); it keeps its own +N.
    const ownReinforce = reward.reinforceLevel;
    if (oldItem) reward.reinforceLevel = oldItem.reinforceLevel || 0;
    this.itemFilter.scoreItem(reward);
    reward.reinforceLevel = ownReinforce;
    if (oldItem) this.itemFilter.scoreItem(oldItem);

    if (reward.slot === 'Main Hand') {
      // Main hand uses a DPS ratio rule rather than the weight score.
      if (reward instanceof Weapon && mainHand) {
        const order = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'];
        const ratio = order.indexOf(reward.rarity) < order.indexOf(mainHand.rarity) ? 1 : 1.5;
        if (weaponBeats(reward, mainHand as Weapon, ratio)) {
          player.inventorySet.addItem(reward);
          this.players.updateAllBonuses();
        }
      }
      return;
    }

    const isUpgrade = !oldItem || oldItem.lastUpdatedWeight <= reward.lastUpdatedWeight;
    if (isUpgrade) {
      player.inventorySet.addItem(reward);
      this.players.updateAllBonuses();
    }
  }

  /**
   * Rebirth when the run has genuinely stalled.
   *
   * Rebirth is a deliberate player action, not something that fires after every kill.
   * The simulation models a sensible player: reforge once the build can no longer make
   * headway, which is what the death-streak fallback is already detecting.
   */
  private maybeRebirth(): void {
    if (!this.config.autoMode || !this.config.rebirth) return;
    if (!this.players.canUpgradeWeapon) return;
    const after = this.config.rebirthAfterDeaths;
    if (!after || this.consecutiveDeaths < after) return;
    this.doRebirth();
  }

  /** Reforge and start the next run (mirrors CombatManagerService.performRebirth). */
  private doRebirth(): void {
    this.rebirthLevels.push(this.players.player.level);
    this.runFights.push(this.fights - this.runStartFight);
    const reforged = this.players.player.inventorySet.slots.get('Main Hand');
    this.rebirthWeapons.push(reforged ? `${reforged.tierLabel} L${reforged.level}` : 'none');
    this.runStartFight = this.fights;
    this.runLevelFights.push({});
    this.players.upgradeWeapon();
    this.bossesClearedThisRun = [];
    this.gateLevel = 0;
    this.gateFightIndex = 0;
    this.rebirths++;
    this.consecutiveDeaths = 0;

    const weapon = this.players.player.inventorySet.slots.get('Main Hand');
    this.currentWeaponTier = weapon?.tierLabel ?? 'Unknown';
  }

  // ---------------------------------------------------------------- spending

  private spendResearchCredits(): void {
    const keys = Object.keys(this.players.researchUpgrades);
    let boughtSomething = true;

    while (boughtSomething) {
      boughtSomething = false;
      for (const key of keys) {
        const cost = this.players.getResearchUpgradeCost(key);
        if (this.players.researchCredits >= cost && this.players.purchaseResearchUpgrade(key)) {
          boughtSomething = true;
          this.firstResearchLevel ??= this.players.player.level;
        }
      }
    }
  }

  /**
   * Reinforce the equipped item with the fewest reinforcements, whenever it is
   * affordable. Approximates a player who spends gold as it comes in.
   */
  private spendGoldOnSmithing(): void {
    const player = this.players.player;
    const picked = pickSmithTarget(player.inventorySet.slots, this.config.smithPolicy ?? DEFAULT_SMITH_POLICY);
    if (!picked) return;
    const target = picked.item;
    const lowest = picked.level;

    const cost = reinforceCost(target, lowest, this.prestige.smithCostMultiplier);
    if (this.players.gold < cost) return;

    this.players.gold -= cost;
    this.goldSpent += cost;
    (target as any).reinforceLevel = lowest + 1;
    this.reinforcements++;
    this.firstReinforceLevel ??= player.level;
  }

  // ---------------------------------------------------------------- output

  private maybeSample(): void {
    if (!this.config.sampleEveryFights) return;
    if (this.fights % this.config.sampleEveryFights !== 0) return;

    const player = this.players.player;
    this.samples.push({
      fight: this.fights,
      timeSeconds: Math.round(this.simTimeMs / 1000),
      level: player.level,
      gold: this.players.gold,
      dps: this.currentDps(),
      ehp: player.EHP,
      rebirths: this.rebirths
    });
  }

  private currentDps(): number {
    return this.players.attacks.reduce((sum, a) => {
      const avg = (a.minDmg + a.maxDmg) / 2;
      return sum + avg / a.attSpd;
    }, 0);
  }

  private buildResult(computeMs: number): SimResult {
    const player = this.players.player;
    const mainHand = player.inventorySet.slots.get('Main Hand');

    this.detectBalanceWarnings();

    return {
      config: this.config,
      reachedTarget: player.level >= this.config.targetLevel,
      finalLevel: player.level,
      highestLevel: this.highestLevel,

      totalFights: this.fights,
      wins: this.wins,
      deaths: this.deaths,
      rebirths: this.rebirths,

      timeSeconds: Math.round(this.simTimeMs / 1000),
      computeMs,

      goldEarned: this.goldEarned,
      goldSpent: this.goldSpent,
      finalGold: this.players.gold,

      researchCreditsEarned: this.researchEarned,
      researchLevels: { ...this.players.researchUpgrades },

      setTokens: this.players.setTokens,
      setPiecesDropped: this.setPieces,
      milestoneBossesKilled: this.milestoneKills,

      lootByRarity: { ...this.lootByRarity },
      fightsByTier: { ...this.fightsByTier },
      lossesByTier: { ...this.lossesByTier },
      lootValueEarned: Math.round(this.lootValueEarned * 100) / 100,
      lootRate: this.simTimeMs > 0
        ? Math.round((this.lootValueEarned / (this.simTimeMs / 1000)) * 10000) / 10000
        : 0,
      reinforcementsBought: this.reinforcements,
      firstReinforceLevel: this.firstReinforceLevel,
      firstResearchLevel: this.firstResearchLevel,
      firstSkillSpendLevel: this.firstSkillSpendLevel,

      finalStats: {
        level: player.level,
        strength: player.strength,
        stamina: player.stamina,
        agility: player.agility,
        intellect: player.intellect,
        spirit: player.spirit,
        armor: player.totalArmor,
        maxHp: player.maxHp,
        dps: this.currentDps(),
        ehp: player.EHP,
        critChance: player.critChance,
        dodgeChance: player.dodgeChance
      },

      weaponRarity: mainHand?.rarity ?? 'None',
      samples: this.samples,
      wallLevel: this.computeWallLevel(),
      rebirthLevels: [...this.rebirthLevels],
      runFights: [...this.runFights],
      fightsAtLevel: { ...this.fightsAtLevel },
      winsAtLevel: { ...this.winsAtLevel },
      rebirthWeapons: [...this.rebirthWeapons],
      runLevelFights: this.runLevelFights.map(r => ({ ...r })),
      bossesCleared: [...this.bossFirstClears].sort((a, b) => a - b),
      warnings: this.warnings
    };
  }

  /** Level of the first rebirth (the first wall), else where the run stalled. */
  private computeWallLevel(): number | null {
    return this.rebirthLevels[0] ?? this.stalledAt;
  }

  /**
   * Flag balance problems worth a human look. These are heuristics, not
   * assertions - the test suite decides which of them should fail a build.
   */
  private detectBalanceWarnings(): void {
    const player = this.players.player;

    if (!this.samples.length) return;

    // A run that never reaches its target is either too slow or hard-blocked.
    if (player.level < this.config.targetLevel) {
      this.warnings.push(
        `Did not reach level ${this.config.targetLevel} in ${this.fights} fights ` +
        `(stopped at ${player.level}, peak ${this.highestLevel}).`
      );
    }

    // Rebirth thrash: repeatedly resetting from a low level means the player
    // is capped rather than progressing.
    if (this.rebirths > 8) {
      const late = this.rebirthLevels.slice(-5);
      const avg = late.reduce((a, b) => a + b, 0) / Math.max(1, late.length);
      if (avg < this.config.targetLevel / 2) {
        this.warnings.push(
          `Rebirth thrash: ${this.rebirths} rebirths, last few triggered at avg level ` +
          `${avg.toFixed(1)}. Auto mode rebirths on every kill where canUpgradeWeapon ` +
          `holds, which caps effective level near weaponLevel/2.`
        );
      }
    }

    // Death rate tells us whether the difficulty curve is survivable.
    const deathRate = this.deaths / Math.max(1, this.fights);
    if (deathRate > 0.35) {
      this.warnings.push(
        `High death rate: ${(deathRate * 100).toFixed(1)}% of ${this.fights} fights.`
      );
    }

    // Gold that only ever accumulates means sinks are mispriced.
    if (this.goldSpent === 0 && this.goldEarned > 500) {
      this.warnings.push(
        `Gold sink unused: earned ${this.goldEarned} gold, spent none. ` +
        `Reinforcement costs may be out of reach.`
      );
    }

    // Feature introduced long before it is usable.
    const firstSample = this.samples[0];
    if (firstSample && firstSample.level >= SMITHING_LEVEL && firstSample.gold < 50) {
      this.warnings.push(
        `Smithing unlocks at level ${SMITHING_LEVEL} but the player had only ${firstSample.gold} gold ` +
        `at level ${firstSample.level}.`
      );
    }
  }
}

/** Convenience wrapper for one-off runs. */
export function runSimulation(config: Partial<SimConfig> & { smithPolicy?: SmithPolicy } = {}): SimResult {
  return new SimulationEngine().run(config);
}

/** One class's row in the CLASS PARITY report (D7). */
export interface ClassParityRow {
  playerClass: SimClass;
  /** Rank-0 wall per seed (first rebirth level, or where the run stalled). */
  walls: number[];
  /** Fights to reach the target level (default 60) per seed. */
  fightsTo60: number[];
  wallMedian: number;
  fightsMedian: number;
}

function medianOf(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Wall level and fights-to-60 per class over the given seeds (Balanced policy). */
export function classParity(seeds: number[] = [1, 2, 3], overrides: Partial<SimConfig> = {}, fightsTarget = 60): ClassParityRow[] {
  return (['warrior', 'rogue', 'mage'] as SimClass[]).map(playerClass => {
    const walls = seeds.map(seed => runSimulation({
      ...overrides, seed, playerClass, riskPolicy: 'Balanced', targetLevel: 400, maxFights: 40_000,
      stallFights: 250, rebirthAfterDeaths: 0, sampleEveryFights: 0, maxRebirths: 1
    }).wallLevel ?? 400);
    const fightsTo60 = seeds.map(seed => runSimulation({
      ...overrides, seed, playerClass, targetLevel: fightsTarget, maxFights: 40_000, sampleEveryFights: 0
    }).totalFights);
    return { playerClass, walls, fightsTo60, wallMedian: medianOf(walls), fightsMedian: medianOf(fightsTo60) };
  });
}

/** One reforge rank's row in the REFORGE LOOP report. */
export interface ReforgeLoopRow {
  rank: number;
  /** Wall (level at the reforge) per seed; 0 when the run never got that far. */
  walls: number[];
  wallMedian: number;
  /** Fights the run took to first reach its own wall, per seed. */
  fightsToWall: number[];
  /** Fights the run took to reach the previous rank's wall, per seed (rank 0: none). */
  fightsToPrevWall: number[];
  /**
   * Median of (fights to the previous wall this run) / (fights the previous run took
   * to reach that wall). 0.4 means the old wall fell in 40% of the fights. Rank 0: 0.
   */
  prevWallRatio: number;
}

/**
 * The core loop (push to a wall, reforge, blast past it): one long run per seed that
 * reforges after `stallFights` fights without a level, measured per reforge rank.
 */
export function reforgeLoop(seeds: number[] = [1, 2, 3, 4, 5], ranks = 6, overrides: Partial<SimConfig> = {}): ReforgeLoopRow[] {
  const results = seeds.map(seed => runSimulation({
    seed, riskPolicy: 'Balanced', targetLevel: 400, maxFights: 60_000,
    stallFights: 250, rebirthAfterDeaths: 0, sampleEveryFights: 0, maxRebirths: ranks, ...overrides
  }));
  const rows: ReforgeLoopRow[] = [];
  for (let rank = 0; rank < ranks; rank++) {
    const walls = results.map(r => r.rebirthLevels[rank] ?? 0);
    const fightsToWall = results.map((r, i) => walls[i] ? r.runLevelFights[rank]?.[walls[i]] ?? 0 : 0);
    const ratios: number[] = [];
    const fightsToPrevWall = results.map(r => {
      const prev = r.rebirthLevels[rank - 1];
      if (rank === 0 || !prev || !r.rebirthLevels[rank]) return 0;
      const now = r.runLevelFights[rank]?.[prev] ?? 0;
      const before = r.runLevelFights[rank - 1]?.[prev] ?? 0;
      if (now && before) ratios.push(now / before);
      return now;
    });
    rows.push({
      rank, walls, wallMedian: medianOf(walls), fightsToWall, fightsToPrevWall,
      prevWallRatio: ratios.length ? Math.round(medianOf(ratios) * 100) / 100 : 0
    });
  }
  return rows;
}
