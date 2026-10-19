import {Injectable} from '@angular/core';
import {MONSTER_AFFIX_BONUSES, MonsterBonus} from "../models/entity.model";
import {Item} from "../models/item.model";
import {Relic, awakenMultiplier} from "./relic-manager.service";
import {SetEffects, calculateSetEffects, calculateSetStatBonuses, getActiveSetBonuses, ITEM_SETS} from "../models/item-set.model";

/** A stat bonus block: per channel (capitalised stat name), a flat add and a fractional percent. */
export type BonusBlock = Partial<Record<string, {flat: number, percent: number}>>;

/** The stats bestiary bonuses can raise. */
const BESTIARY_STATS = ["Strength", "Stamina", "Agility", "Intellect", "Spirit", "Armor", "Crit", "Dodge"] as const;

/** Set data uses lowercase names; the player's channels use capitalised names. */
const SET_STAT_CHANNELS: Record<string, string> = {
  strength: 'Strength', agility: 'Agility', intellect: 'Intellect', spirit: 'Spirit',
  stamina: 'Stamina', armor: 'Armor', crit: 'Crit', dodge: 'Dodge'
};

/**
 * Builds the player's bonus blocks (research, set, relic, bestiary) from their sources
 * (CORE-7: split out of PlayerManagementService).
 *
 * Stateless and dependency-free on purpose: every method is a pure function of its inputs,
 * so PlayerManagementService (which the simulation constructs with `new`) can fall back to a
 * plain instance without creating a second copy of any game state.
 */
@Injectable({
  providedIn: 'root'
})
export class BonusAggregatorService {

  /** Add `flat` and `percent` to `map[key]`. */
  accumulate(map: BonusBlock, key: string, flat: number, percent: number): void {
    const prev = map[key] || {flat: 0, percent: 0};
    map[key] = {
      flat:    prev.flat    + flat,
      percent: prev.percent + percent
    };
  }

  /** Research Bank stat block. Treasure Hunter and Quick Learner pay through gold and XP, not stats. */
  researchBonuses(upgrades: Record<string, number>): BonusBlock {
    const bonuses: BonusBlock = {};

    // Combat Mastery: +5% Strength and +5% Intellect per level
    const combatLevel = upgrades['combatMastery'] || 0;
    if (combatLevel > 0) {
      this.accumulate(bonuses, 'Strength', 0, combatLevel * 0.05);
      this.accumulate(bonuses, 'Intellect', 0, combatLevel * 0.05);
    }

    // Defensive Training: +5% defense per level (armor and HP)
    const defenseLevel = upgrades['defensiveTraining'] || 0;
    if (defenseLevel > 0) {
      this.accumulate(bonuses, 'Armor', 0, defenseLevel * 0.05);
      this.accumulate(bonuses, 'Stamina', 0, defenseLevel * 0.05);
    }

    return bonuses;
  }

  /** Stat block and non-stat effects of the set bonuses active on the equipped items. */
  setBonuses(slots: Map<string, Item>): { bonuses: BonusBlock, effects: SetEffects } {
    const activeBonuses = getActiveSetBonuses(slots, ITEM_SETS);
    const statBonuses = calculateSetStatBonuses(activeBonuses);

    // Set data uses whole-number percents; the channels use fractions.
    const bonuses: BonusBlock = {};
    statBonuses.forEach((value: {flat: number, percent: number}, stat: string) => {
      const channel = SET_STAT_CHANNELS[stat.toLowerCase()];
      if (!channel) return;
      const cur = bonuses[channel] ?? {flat: 0, percent: 0};
      cur.flat += value.flat;
      cur.percent += value.percent / 100;
      bonuses[channel] = cur;
    });
    return { bonuses, effects: calculateSetEffects(activeBonuses) };
  }

  /**
   * Relic stat block from the active relics at their current levels, accumulated into `block`
   * (a fresh one by default).
   */
  relicBonuses(relics: Relic[], block: BonusBlock = {}): BonusBlock {
    relics.forEach(r => this.applyRelicBonus(block, r));
    return block;
  }

  /** Map each relic to its stat bonus. */
  private applyRelicBonus(block: BonusBlock, r: Relic): void {
    // Awakening adds +20% of the relic's bonus per level.
    const lvl = r.level * awakenMultiplier(r);

    switch (r.id) {
      case 'r1': // Totem of Precision: +0.10% Crit Chance per level
        this.accumulate(block, 'Crit',  0, 0.001 * lvl);
        break;

      case 'r2': // Idol of Fortitude: +0.10% Armor per level
        this.accumulate(block, 'Armor', 0, 0.001 * lvl);
        break;

      case 'r3': // Sunstone Relic: +0.5 Strength per level
        this.accumulate(block, 'Strength', 0.5 * lvl, 0);
        break;

      case 'r4': // Moonlace Charm: +0.10% Dodge per level
        this.accumulate(block, 'Dodge', 0, 0.001 * lvl);
        break;

      case 'r12': // Vial of Vitality: +0.50% Max HP per level → translates to Stamina bonus
        this.accumulate(block, 'Stamina', 0, 0.005 * lvl);
        break;

      case 'r13': // Shard of Shielding: +0.10% DR per level → treat as Armor bonus
        this.accumulate(block, 'Armor', 0, 0.001 * lvl);
        break;

      case 'r14': // Seal of Essence: +0.5 Spirit per level
        this.accumulate(block, 'Spirit', 0.5 * lvl, 0);
        break;

      case 'r15': // Banner of Titans: +0.10% Stamina per level
        this.accumulate(block, 'Stamina', 0, 0.001 * lvl);
        break;

      case 'r20': // Keystone of Mastery: +0.10% DPS per level → treat as Strength percent
        this.accumulate(block, 'Strength', 0, 0.001 * lvl);
        break;

      // Non-stat relics (r5, r8, r9, r10, r11, r16) pay through their own channels
      // (gold, XP, starting level, crit damage, attack speed, drop rate).
    }
  }

  /** Bestiary bonus for one stat: every counted affix kill adds its affix's bonus. */
  bestiaryBonusForStat(bestiary: Record<string, number>, stat: MonsterBonus["stat"]): { flat: number; percent: number } {
    let flat = 0;
    let percent = 0;

    for (const suffix in bestiary) {
      const count = bestiary[suffix];
      const bonus = MONSTER_AFFIX_BONUSES[suffix];
      if (bonus?.stat === stat) {
        flat += bonus.flat * count;
        percent += bonus.percent * count;
      }
    }

    return { flat, percent };
  }

  /** Bestiary bonuses for every stat. */
  bestiaryBonuses(bestiary: Record<string, number>): Partial<Record<MonsterBonus["stat"], { flat: number; percent: number }>> {
    const bonuses: Partial<Record<MonsterBonus["stat"], { flat: number; percent: number }>> = {};
    for (const stat of BESTIARY_STATS) {
      bonuses[stat] = this.bestiaryBonusForStat(bestiary, stat);
    }
    return bonuses;
  }
}
