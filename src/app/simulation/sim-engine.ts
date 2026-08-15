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
import { Item, Weapon } from '../models/item.model';
import { PlayerManagementService } from '../services/player-management.service';
import { ItemGeneratorService } from '../services/item-generator.service';
import { ItemFilterService } from '../services/item-filter.service';
import { RelicManagerService } from '../services/relic-manager.service';
import { PrestigeService } from '../services/prestige.service';
import { TutorialService } from '../services/tutorial.service';
import { rollAttack, withSeededRandom, AttackProfile } from '../utils/combat-math';
import {
  isBossLevel,
  isMilestoneBossLevel,
  getMilestoneBoss,
  getBossRewards,
  awardBossRewards
} from '../models/milestone-boss.model';
import { addOrUpgradeSetItem } from '../models/set-vault.model';
import { canDropSetItem, getSetForDrop, getSlotForSetDrop } from '../models/set-drop.model';
import { SimConfig, SimResult, SimSample, DEFAULT_SIM_CONFIG, SimClass } from './sim-types';
import {
  EncounterPlan,
  planEncounter,
  rollTier,
  rollAffixes,
  allowedTiersAfterDeaths,
  estimateWinChance,
  dangerFromWinChance,
  ENCOUNTER_TIERS,
  TIER_ORDER
} from '../models/encounter.model';
import {
  AffixId,
  affixLootBonus,
  affixDamageReduction,
  affixDodgeChance,
  affixOutgoingDamageMultiplier,
  affixAttackSpeedMultiplier,
  affixIncomingDamageMultiplier,
  affixLifesteal,
  affixRetaliation,
  affixRegenPerSecond
} from '../models/monster-affix.model';

/** In-game milliseconds per unit of attack speed, matching defaultTick at normal speed. */
const TICK_MS = 1000;

/** Guard against a fight that can never resolve (e.g. both sides at 0 dps). */
const MAX_SWINGS_PER_FIGHT = 10_000;

/**
 * How many consecutive losses count as a stalled run worth reforging out of.
 * Matches the point at which the encounter generator has already dropped the player
 * to its safest tier.
 */
const REBIRTH_AFTER_DEATHS = 6;

interface Combatant {
  attacks: AttackProfile[];
  /** Next swing time per attack, in simulated ms. */
  nextAt: number[];
}

export class SimulationEngine {
  private relicService!: RelicManagerService;
  private itemGenerator!: ItemGeneratorService;
  private itemFilter!: ItemFilterService;
  private prestige!: PrestigeService;
  private tutorial!: TutorialService;
  private players!: PlayerManagementService;

  private config!: SimConfig;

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

  /**
   * Run a simulation. Pure with respect to global state: Math.random is restored
   * on the way out, and no Angular injector or DOM is touched.
   */
  run(overrides: Partial<SimConfig> = {}): SimResult {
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

    this.itemFilter.setFiltering(true);
    this.itemFilter.setAutoEquip(this.config.autoEquip);

    this.players.player = this.createPlayer(this.config.playerClass);
    this.players.gold = 0;
  }

  /**
   * Build a starting player. The live game's class selection does not yet apply
   * passives (app.component has a standing TODO), so the classes differ only by
   * their starting weapon bias here - deliberately, so the simulation does not
   * imply a class system that isn't wired up yet.
   */
  private createPlayer(playerClass: SimClass): Player {
    const starter = this.itemGenerator.generateItem(3, 'Epic', 'Main Hand');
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
      const monster = this.spawnMonster();
      const playerWon = this.resolveFight(monster);
      this.fights++;

      if (playerWon) {
        this.wins++;
        this.consecutiveDeaths = 0;
        this.lootValueEarned += this.currentPlan?.lootMultiplier ?? 1;
        this.awardKill(monster);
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

      if (this.config.spendResearch) this.spendResearchCredits();
      if (this.config.spendSmithing) this.spendGoldOnSmithing();

      this.maybeSample();
    }
  }

  private spawnMonster(): Monster {
    const level = this.players.player.level;
    const isBoss = isBossLevel(level);
    const rarity = isBoss ? 'Boss' : this.rollMonsterRarity();
    const monster = new Monster(level, rarity, this.wins);

    if (isBoss) {
      // Bosses keep their scripted difficulty.
      this.currentPlan = null;
      return monster;
    }

    this.currentPlan = this.planEncounterFor(monster);
    monster.affixes = this.currentPlan.affixes;
    monster.maxHpOverride =
      Math.max(1, Math.round(monster.maxHp * this.currentPlan.powerMultiplier));
    monster.currentHp = monster.maxHp;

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
    const stats = {
      playerDps: this.currentDps(),
      playerEhp: player.EHP,
      baseMonsterHp: monster.maxHp,
      baseMonsterDps: this.estimateMonsterDps(monster)
    };

    const allowed = allowedTiersAfterDeaths(this.consecutiveDeaths);

    if (allowed.length === TIER_ORDER.length) {
      return planEncounter(this.config.riskPolicy, Math.random, stats);
    }

    const tier = rollTier(this.config.riskPolicy, Math.random, allowed);
    const def = ENCOUNTER_TIERS[tier];
    const affixes = rollAffixes(def.affixCount, Math.random);
    const winChance = estimateWinChance(
      stats.playerDps,
      stats.playerEhp,
      stats.baseMonsterHp * def.powerMultiplier,
      stats.baseMonsterDps * def.powerMultiplier,
      affixes
    );

    return {
      tier,
      affixes,
      powerMultiplier: def.powerMultiplier,
      lootMultiplier: def.lootMultiplier + affixLootBonus(affixes),
      danger: dangerFromWinChance(winChance),
      estimatedWinChance: winChance
    };
  }

  private estimateMonsterDps(monster: Monster): number {
    const weapon = this.itemGenerator.generateItem(
      monster.level, 'Common', 'Main Hand'
    ) as Weapon;
    const avg = (weapon.minDamage + weapon.maxDamage) / 2;
    const scaled = avg * (1 + monster.percentDmgUp / 100);
    return weapon.attackSpeed > 0 ? scaled / weapon.attackSpeed : scaled;
  }

  private rollMonsterRarity(): 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' {
    const roll = Math.random();
    if (roll < 0.60) return 'Common';
    if (roll < 0.85) return 'Uncommon';
    if (roll < 0.95) return 'Rare';
    if (roll < 0.99) return 'Epic';
    return 'Legendary';
  }

  /**
   * Resolve a fight swing by swing.
   *
   * Mirrors CombatManagerService's scheduling: every player attack repeats on
   * `attSpd * playerSpeedMult` and the monster attack on `attSpd * TICK_MS`,
   * where playerSpeedMult applies the relic speed reduction.
   */
  private resolveFight(monster: Monster): boolean {
    const player = this.players.player;
    player.heal();
    player.healMana();

    const speedReduction = Math.min(0.95, this.relicService.totalSpeedReduction);
    const playerSpeedMult = TICK_MS * Math.max(0.05, 1 - speedReduction);

    const monsterWeapon = this.itemGenerator.generateItem(
      monster.level,
      'Common',
      'Main Hand'
    ) as Weapon;

    const playerSide: Combatant = {
      attacks: this.players.attacks,
      nextAt: []
    };
    playerSide.nextAt = playerSide.attacks.map(a => a.attSpd * playerSpeedMult);

    const monsterAttack: AttackProfile = {
      minDmg: Math.floor(monsterWeapon.minDamage * (1 + monster.percentDmgUp / 100)),
      maxDmg: Math.ceil(monsterWeapon.maxDamage * (1 + monster.percentDmgUp / 100)),
      attSpd: monsterWeapon.attackSpeed
    };
    const monsterSide: Combatant = {
      attacks: [monsterAttack],
      nextAt: [monsterAttack.attSpd * TICK_MS]
    };

    const critDmgBonus = this.relicService.totalCritDmgBonus;
    const affixes: AffixId[] = monster.affixes ?? [];
    let elapsed = 0;
    let lastSwingAt = 0;
    let swings = 0;

    while (player.currentHp > 0 && monster.currentHp > 0 && swings < MAX_SWINGS_PER_FIGHT) {
      // Find the next swing across both sides.
      let bestTime = Infinity;
      let bestSide: Combatant | null = null;
      let bestIndex = -1;

      for (const side of [playerSide, monsterSide]) {
        for (let i = 0; i < side.nextAt.length; i++) {
          if (side.nextAt[i] < bestTime) {
            bestTime = side.nextAt[i];
            bestSide = side;
            bestIndex = i;
          }
        }
      }

      if (!bestSide || bestTime === Infinity) break;

      elapsed = bestTime;
      const attack = bestSide.attacks[bestIndex];
      const isPlayerSwing = bestSide === playerSide;

      const { damage, wasCrit } = rollAttack(
        attack,
        isPlayerSwing ? player.critChance : monster.critChance,
        critDmgBonus
      );

      const ctx = {
        playerHpFraction: player.maxHp > 0 ? player.currentHp / player.maxHp : 0,
        elapsedSeconds: elapsed / 1000,
        wasCrit,
        playerAttackSpeed: attack.attSpd
      };

      // Regeneration is applied over the interval since the previous swing so it
      // scales with fight length rather than swing count.
      const regen = affixRegenPerSecond(affixes, monster.maxHp);
      if (regen > 0 && elapsed > lastSwingAt) {
        const seconds = (elapsed - lastSwingAt) / 1000;
        monster.currentHp = Math.min(
          monster.maxHp,
          monster.currentHp + regen * seconds
        );
      }
      lastSwingAt = elapsed;

      if (isPlayerSwing) {
        let outgoing = damage;
        outgoing *= affixIncomingDamageMultiplier(affixes, ctx);
        outgoing *= 1 - affixDamageReduction(affixes);

        if (Math.floor(Math.random() * 100) + 1 <= affixDodgeChance(affixes)) {
          outgoing = 0;
        }

        monster.takeDamage(Math.max(0, Math.round(outgoing)));

        const thorns = affixRetaliation(affixes, monster.maxHp, ctx);
        if (thorns > 0) {
          player.takeDamage(Math.round(thorns));
        }

        bestSide.nextAt[bestIndex] = elapsed + attack.attSpd * playerSpeedMult;
      } else {
        const outgoing = damage * affixOutgoingDamageMultiplier(affixes, ctx);
        const dealt = player.takeDamage(Math.max(0, Math.round(outgoing)));

        const healed = affixLifesteal(affixes, dealt);
        if (healed > 0) {
          monster.currentHp = Math.min(monster.maxHp, monster.currentHp + Math.round(healed));
        }

        bestSide.nextAt[bestIndex] =
          elapsed + attack.attSpd * TICK_MS * affixAttackSpeedMultiplier(affixes, ctx);
      }

      swings++;
    }

    if (swings >= MAX_SWINGS_PER_FIGHT) {
      this.warnings.push(
        `Fight at level ${player.level} hit the swing cap - neither side could kill the other.`
      );
    }

    this.simTimeMs += elapsed;
    return monster.currentHp <= 0 && player.currentHp > 0;
  }

  // ---------------------------------------------------------------- rewards

  /** Mirrors CombatManagerService.endCombat()'s reward pipeline. */
  private awardKill(monster: Monster): void {
    const player = this.players.player;

    this.players.registerMonsterKill(monster.name, monster.level);
    this.goldEarned += 1; // registerMonsterKill awards 1 gold

    const mainHand = player.inventorySet.slots.get('Main Hand') as Weapon;
    const wLevel = Math.max(1, mainHand?.level ?? player.level);
    const mLevel = monster.level;

    const levelBefore = player.level;
    const isMilestone = isMilestoneBossLevel(levelBefore);

    const expMultiplier = wLevel < mLevel ? Math.min(3, mLevel / wLevel) : 1;
    const baseExp = Math.round(monster.xpAwarded * expMultiplier);
    const relicExpBonus = this.relicService.totalExpBonusPercent;
    const researchExpMultiplier = this.players.getResearchExpMultiplier();
    const finalExp = Math.round(baseExp * (1 + relicExpBonus) * researchExpMultiplier);

    player.addExp(finalExp);
    this.relicService.addExp(finalExp);
    this.prestige.addXp(1);

    this.players.awardResearchCredits(1);
    this.researchEarned += 1;

    if (isMilestone) {
      this.milestoneKills++;
      const boss = getMilestoneBoss(levelBefore);
      if (boss) {
        const rewards = getBossRewards(boss, false);
        const result = awardBossRewards(rewards, this.players.gold, player.skillPoints);

        if (result.setTokens > 0) {
          this.players.awardSetTokens(result.setTokens);
        }
        const skillPointsGained = result.skillPoints - player.skillPoints;
        for (let i = 0; i < skillPointsGained; i++) {
          this.players.addSkillPoint();
        }
        const goldGained = result.gold - this.players.gold;
        if (goldGained > 0) {
          const mult = this.players.getResearchGoldMultiplier();
          const finalGold = Math.round(goldGained * mult);
          this.players.addGold(finalGold);
          this.goldEarned += finalGold;
        }
      }
    }

    this.players.checkUnlocks();
    this.handleLoot(monster);
  }

  private handleLoot(monster: Monster): void {
    const player = this.players.player;
    const mainHand = player.inventorySet.slots.get('Main Hand') as Weapon;

    let reward: Item | undefined;

    // Boss levels can drop a set piece.
    if (isBossLevel(player.level)) {
      const vault = this.players.setVault;
      const vaultedSetIds = Object.keys(vault.sets);
      const dropInfo = canDropSetItem(player.level, vaultedSetIds.length);
      if (dropInfo.canDrop) {
        const setToDrop = getSetForDrop(player.level, undefined, vaultedSetIds);
        if (setToDrop) {
          const ownedSlots = vault.sets[setToDrop.id] ? Object.keys(vault.sets[setToDrop.id]) : [];
          const slot = getSlotForSetDrop(setToDrop, ownedSlots);
          reward = this.itemGenerator.generateSetItem(
            player.level,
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
      const slot = mainHand && mainHand.level * 3 < player.level ? 'Main Hand' : undefined;
      const avoidWeapon = !!mainHand && mainHand.level >= player.level;
      const minDropRarity = this.itemGenerator.getMinDropRarity(monster.rarity);
      // Harder encounters roll loot as though the monster were higher level, matching
      // CombatManagerService so the simulation predicts the real reward curve.
      const lootMultiplier = this.currentPlan?.lootMultiplier ?? 1;
      reward = this.itemGenerator.generateItem(
        Math.max(monster.level, player.level) * lootMultiplier,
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

    this.itemFilter.scoreItem(reward);
    const oldItem = player.inventorySet.slots.get(reward.slot);
    if (oldItem) this.itemFilter.scoreItem(oldItem);

    if (reward.slot === 'Main Hand') {
      // Main hand uses a DPS ratio rule rather than the weight score.
      if (reward instanceof Weapon && mainHand) {
        const order = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'];
        const ratio = order.indexOf(reward.rarity) < order.indexOf(mainHand.rarity) ? 1 : 1.5;
        if (parseFloat(reward.DPS) > parseFloat(mainHand.DPS) * ratio) {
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
    if (!this.config.autoMode) return;
    if (!this.players.canUpgradeWeapon) return;
    if (this.consecutiveDeaths < REBIRTH_AFTER_DEATHS) return;

    this.rebirthLevels.push(this.players.player.level);
    this.players.upgradeWeapon();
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
    let target: Item | undefined;
    let lowest = Infinity;

    player.inventorySet.slots.forEach(item => {
      if (!item) return;
      const level = (item as any).reinforceLevel ?? 0;
      if (level < lowest) {
        lowest = level;
        target = item;
      }
    });

    if (!target) return;

    const cost = this.reinforcementCost(target, lowest);
    if (this.players.gold < cost) return;

    this.players.gold -= cost;
    this.goldSpent += cost;
    (target as any).reinforceLevel = lowest + 1;
    this.reinforcements++;
  }

  /** Matches the smithing panel: base cost doubling per reinforcement level. */
  private reinforcementCost(item: Item, currentLevel: number): number {
    const base = Math.max(10, Math.round(item.level * 50));
    return base * Math.pow(2, currentLevel);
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
      warnings: this.warnings
    };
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
    if (firstSample && firstSample.level >= 5 && firstSample.gold < 50) {
      this.warnings.push(
        `Smithing unlocks at level 5 but the player had only ${firstSample.gold} gold ` +
        `at level ${firstSample.level}.`
      );
    }
  }
}

/** Convenience wrapper for one-off runs. */
export function runSimulation(config: Partial<SimConfig> = {}): SimResult {
  return new SimulationEngine().run(config);
}
