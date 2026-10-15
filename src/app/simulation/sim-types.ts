/**
 * Types for the headless balance simulation.
 */

import { RiskPolicy, EncounterTier } from '../models/encounter.model';

export type SimClass = 'warrior' | 'rogue' | 'mage';

export interface SimConfig {
  /** Stop once the player reaches this level. */
  targetLevel: number;
  /** Hard cap on simulated fights, so a stalled build can't loop forever. */
  maxFights: number;
  /** Seed for the deterministic RNG. Same seed + same config => same result. */
  seed: number;
  /** Class to simulate. Affects starting stat spread. */
  playerClass: SimClass;
  /** Emulate the "Auto" toggle: rebirth on death instead of ending the run. */
  autoMode: boolean;
  /** Emulate auto-equip of upgrades from loot. */
  autoEquip: boolean;
  /** Spend research credits greedily as they become affordable. */
  spendResearch: boolean;
  /** Spend gold on reinforcing the weakest-reinforced equipped item. */
  spendSmithing: boolean;
  /** Record a progression sample every N fights. 0 disables sampling. */
  sampleEveryFights: number;
  /** Encounter risk appetite. */
  riskPolicy: RiskPolicy;
  /** Seconds of downtime after a loss. */
  recoverySeconds: number;
  /** Reforge when stalled. Off for wall measurements. */
  rebirth: boolean;
  /** Also reforge after this many consecutive deaths (0 = only on a stall). */
  rebirthAfterDeaths: number;
  /** Reforge rank of the starting weapon (a Mythic +N starter when above 0). */
  startReforgeRank: number;
  /** Stop once this many fights pass on one level with no level gained (0 = never). */
  stallFights: number;
  /** End the run at this many reforges (0 = no limit). */
  maxRebirths: number;
  /** Class skills are cast in fights (D7). Off gives the no-skill baseline. */
  skills: boolean;
}

export const DEFAULT_SIM_CONFIG: SimConfig = {
  targetLevel: 100,
  maxFights: 200_000,
  seed: 1,
  playerClass: 'warrior',
  autoMode: true,
  autoEquip: true,
  spendResearch: true,
  spendSmithing: true,
  sampleEveryFights: 100,
  riskPolicy: 'Balanced',
  recoverySeconds: 3,
  rebirth: true,
  rebirthAfterDeaths: 6,
  startReforgeRank: 0,
  stallFights: 0,
  maxRebirths: 0,
  skills: true
};

/** One row of the progression curve. */
export interface SimSample {
  fight: number;
  /** Simulated in-game seconds elapsed, from real attack speeds. */
  timeSeconds: number;
  level: number;
  gold: number;
  dps: number;
  ehp: number;
  rebirths: number;
}

export interface SimResult {
  config: SimConfig;

  /** True if targetLevel was reached before hitting maxFights. */
  reachedTarget: boolean;
  finalLevel: number;
  highestLevel: number;

  totalFights: number;
  wins: number;
  deaths: number;
  rebirths: number;

  /** Simulated in-game seconds, derived from real attack speeds. */
  timeSeconds: number;
  /** Wall-clock milliseconds the simulation itself took. */
  computeMs: number;

  goldEarned: number;
  goldSpent: number;
  finalGold: number;

  researchCreditsEarned: number;
  researchLevels: Record<string, number>;

  setTokens: number;
  setPiecesDropped: number;
  milestoneBossesKilled: number;

  lootByRarity: Record<string, number>;
  /** How many fights landed in each encounter tier. */
  fightsByTier: Record<string, number>;
  /** How many losses occurred in each encounter tier. */
  lossesByTier: Record<string, number>;
  /** Total loot multiplier accumulated from wins, a proxy for reward throughput. */
  lootValueEarned: number;
  /** Loot value per simulated second - the number balance is built around. */
  lootRate: number;
  reinforcementsBought: number;
  /** Player level at the first reinforcement bought (null: none bought). */
  firstReinforceLevel: number | null;
  /** Player level at the first research upgrade bought (null: none bought). */
  firstResearchLevel: number | null;
  /** Level of the first skill-point spend (null if none). */
  firstSkillSpendLevel: number | null;

  finalStats: {
    level: number;
    strength: number;
    stamina: number;
    agility: number;
    intellect: number;
    spirit: number;
    armor: number;
    maxHp: number;
    dps: number;
    ehp: number;
    critChance: number;
    dodgeChance: number;
  };

  weaponRarity: string;
  samples: SimSample[];

  /** Level of the first wall: the first rebirth, or where a no-rebirth run stalled. Null if none. */
  wallLevel: number | null;
  /** Level at each rebirth, in order. Entry k is the wall with k prior reforges. */
  rebirthLevels: number[];
  /** Fights per finished run, one entry per reforge. */
  runFights: number[];
  /** Fights and wins per player level, summed over all runs. */
  fightsAtLevel: Record<number, number>;
  winsAtLevel: Record<number, number>;
  /** Main hand (tier label and level) going into each reforge. */
  rebirthWeapons: string[];
  /** Per run (index = reforge rank): fights into the run when each level was first reached. */
  runLevelFights: Array<Record<number, number>>;
  /** Milestone levels whose boss was beaten. */
  bossesCleared: number[];

  /** Balance problems detected during the run. */
  warnings: string[];
}
