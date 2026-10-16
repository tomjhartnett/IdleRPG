/**
 * Shared reward and progression rules (PLAN.md D3, D5, D6).
 *
 * Pure functions used by both CombatManagerService and the headless simulation, so
 * the live game and the balance numbers cannot drift apart. Nothing here applies a
 * relic or research gold multiplier: PlayerManagementService.addGold(base) owns that.
 */

import { getBossRewards, getMilestoneBoss, isMilestoneBossLevel } from '../models/milestone-boss.model';

export type MonsterRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Boss';

/** Game seconds between a win and the next fight (gives the UI a beat). */
export const WIN_PAUSE_SECONDS = 1;

/** On a gated milestone level, every Nth fight is a boss attempt (the first one included). 2 (was 4): smooths boss-attempt luck (Q-11 b, B23). */
export const BOSS_ATTEMPT_EVERY = 2;

/** Repeat clears of a boss level (after a rebirth) pay this fraction of the full reward. */
export const REPEAT_BOSS_PAYOUT = 0.25;

/** XP needed to go from `level` to `level + 1`. Mirrors Player.xpToNextLevel. */
export function xpToNextLevelFor(level: number): number {
  return Math.round(10 * Math.pow(level, 1.4));
}

/** Caps on the XP level-gap multiplier (see victoryXp). */
export const XP_GAP_TUNING = {
  /** Weapon below the monster's level: catch-up bonus cap. */
  catchUpCap: 3,
  /** Weapon above the monster's level (a reforged weapon re-clearing old levels). */
  blastCap: 8
};

/**
 * XP for a win. The further the weapon's level is from the monster's, the more XP, up
 * to a cap (XP_GAP_TUNING): a weapon below the monster's level is a catch-up bonus, and a reforged weapon
 * above it (levels already cleared in an earlier run) blasts back to the old wall.
 * Relic and research multipliers apply after.
 */
export function victoryXp(
  monsterXpAwarded: number,
  monsterLevel: number,
  weaponLevel: number,
  relicExpBonus: number,
  researchExpMultiplier: number
): number {
  const wLevel = Math.max(1, weaponLevel);
  const mLevel = Math.max(1, monsterLevel);
  const expMultiplier = Math.max(
    Math.min(XP_GAP_TUNING.catchUpCap, mLevel / wLevel),
    Math.min(XP_GAP_TUNING.blastCap, wLevel / mLevel)
  );
  const baseExp = Math.round(monsterXpAwarded * expMultiplier);
  return Math.round(baseExp * (1 + relicExpBonus) * researchExpMultiplier);
}

const RARITY_GOLD: Record<MonsterRarity, number> = {
  Common: 1, Uncommon: 1.2, Rare: 1.5, Epic: 2, Legendary: 3, Boss: 5
};

/**
 * Base gold for a win (D6): scales with monster level, rarity and the encounter
 * tier's loot multiplier. Multipliers from relics and research are applied by addGold.
 */
export function baseGold(monsterLevel: number, rarity: MonsterRarity, lootMultiplier = 1): number {
  const level = Math.max(1, monsterLevel);
  const raw = (2 + level * 1.5) * (RARITY_GOLD[rarity] ?? 1) * Math.max(0.1, lootMultiplier);
  return Math.max(1, Math.round(raw));
}

/**
 * Item level for normal loot. Easier tiers (loot multiplier below 1) roll lower-level
 * items; harder tiers pay in gold and drop odds, never in item level. Loot never
 * outlevels the player: a weapon above the player's level would block the next
 * reforge (canUpgradeWeapon needs player level >= weapon level) and stall the loop.
 */
export function lootLevel(monsterLevel: number, playerLevel: number, lootMultiplier = 1): number {
  const base = Math.max(monsterLevel, playerLevel);
  const level = Math.floor(base * Math.min(1, lootMultiplier));
  return Math.max(1, Math.min(level, Math.floor(Math.max(1, playerLevel))));
}

/** True while `level` is a milestone whose boss has not been beaten this run. */
export function isGatedLevel(level: number, bossesClearedThisRun: readonly number[]): boolean {
  return isMilestoneBossLevel(level) && !bossesClearedThisRun.includes(level);
}

/** Whether the `fightIndexAtGate`-th fight (0-based) on a gated level is a boss attempt. */
export function isBossAttempt(fightIndexAtGate: number): boolean {
  return fightIndexAtGate % BOSS_ATTEMPT_EVERY === 0;
}

/**
 * How much of `gain` XP the player may actually bank. Progress stops one point short
 * of the next level on any milestone level whose boss has not been beaten this run,
 * including milestones crossed part-way through a large XP gain.
 */
export function gatedXp(
  level: number,
  currentXp: number,
  gain: number,
  bossesClearedThisRun: readonly number[]
): number {
  let lvl = level;
  let cur = currentXp;
  let remaining = Math.max(0, gain);
  let granted = 0;

  for (let guard = 0; guard < 10_000 && remaining > 0; guard++) {
    const need = xpToNextLevelFor(lvl);
    if (isGatedLevel(lvl, bossesClearedThisRun)) {
      const room = Math.max(0, need - 1 - cur);
      return granted + Math.min(room, remaining);
    }
    if (cur + remaining < need) {
      return granted + remaining;
    }
    const step = need - cur;
    granted += step;
    remaining -= step;
    cur = 0;
    lvl++;
  }
  return granted + remaining;
}

export interface BossPayout {
  gold: number;
  skillPoints: number;
  setTokens: number;
  relicMaterials: number;
}

/**
 * Rewards for beating the boss of milestone `level`. The first clear in the
 * character's lifetime pays in full (guaranteed + first-clear bonus); repeat clears
 * pay REPEAT_BOSS_PAYOUT of the guaranteed rewards.
 */
export function bossPayout(level: number, firstClear: boolean): BossPayout {
  const boss = getMilestoneBoss(level);
  const out: BossPayout = { gold: 0, skillPoints: 0, setTokens: 0, relicMaterials: 0 };
  if (!boss) return out;

  const scale = firstClear ? 1 : REPEAT_BOSS_PAYOUT;
  for (const reward of getBossRewards(boss, firstClear)) {
    const amount = Math.floor(reward.amount * scale);
    switch (reward.type) {
      case 'gold': out.gold += amount; break;
      case 'skill_point': out.skillPoints += amount; break;
      case 'set_token': out.setTokens += amount; break;
      case 'relic_material': out.relicMaterials += amount; break;
    }
  }
  return out;
}
