import { ITEM_SETS, ItemSet, SetEffects, calculateSetEffects, calculateSetStatBonuses } from '../../models/item-set.model';
import { InventorySet } from '../../models/inventory-set.model';
import { Player } from '../../models/entity.model';
import { ClassId } from '../../engine/abilities';

/** Reference level and weapon for the set power comparison. */
export const REF_LEVEL = 50;
export const REF_WEAPON_HIT = 100;
/** Rough worth of one skill level (the engine's damage skills gain ~5% per rank, defensive ones less). */
export const SKILL_LEVEL_DPS = 0.04;
export const SKILL_LEVEL_EHP = 0.02;
/** Gold and XP are not combat power; each percent counts as this much combat percent. */
export const UTILITY_WEIGHT = 0.3;

export interface SetPower { id: string; name: string; dpsGain: number; ehpGain: number; utility: number; score: number; }

const CHANNELS: Record<string, string> = {
  strength: 'Strength', agility: 'Agility', intellect: 'Intellect', spirit: 'Spirit',
  stamina: 'Stamina', armor: 'Armor', crit: 'Crit', dodge: 'Dodge'
};

function build(classId: ClassId, set: ItemSet | null): { dps: number; ehp: number } {
  const p = new Player(new InventorySet(), REF_LEVEL);
  p.classId = classId;
  let fx: SetEffects = { critDamage: 0, goldPercent: 0, xpPercent: 0, skillLevels: 0 };
  if (set) {
    const active = set.bonuses.map(bonus => ({ setId: set.id, bonus }));
    const bag: Record<string, { flat: number; percent: number }> = {};
    calculateSetStatBonuses(active).forEach((v, stat) => {
      const ch = CHANNELS[stat.toLowerCase()];
      if (!ch) return;
      const c = bag[ch] ?? { flat: 0, percent: 0 };
      c.flat += v.flat; c.percent += v.percent / 100; bag[ch] = c;
    });
    p.setBonuses = bag;
    fx = calculateSetEffects(active);
  }
  const passives = p.classPassives;
  const hit = classId === 'mage'
    ? REF_WEAPON_HIT * (1 + p.intellect / 1000) * (1 + passives.spellDamagePercent)
    : REF_WEAPON_HIT * (1 + p.percentDmgUp / 100);
  const critMult = 1 + p.critChance / 100 * (1 + passives.critDamage + fx.critDamage / 100);
  const dps = hit * critMult * (1 + SKILL_LEVEL_DPS * fx.skillLevels);
  const ehp = p.EHP * (1 + SKILL_LEVEL_EHP * fx.skillLevels);
  return { dps, ehp };
}

/** Power of a set's full 6-piece bonus on a level-50 reference player (best of a physical and a caster build). */
export function scoreSet(set: ItemSet): SetPower {
  let best: SetPower | null = null;
  for (const cls of ['warrior', 'mage'] as ClassId[]) {
    const base = build(cls, null), withSet = build(cls, set);
    const fx = calculateSetEffects(set.bonuses.map(bonus => ({ setId: set.id, bonus })));
    const dpsGain = withSet.dps / base.dps - 1;
    const ehpGain = withSet.ehp / base.ehp - 1;
    const utility = (fx.goldPercent + fx.xpPercent) / 100 * UTILITY_WEIGHT;
    const score = Math.sqrt((1 + dpsGain) * (1 + ehpGain)) - 1 + utility;
    if (!best || score > best.score) best = { id: set.id, name: set.name, dpsGain, ehpGain, utility, score };
  }
  return best!;
}

export function scoreAllSets(sets: ItemSet[] = ITEM_SETS): SetPower[] {
  return sets.map(scoreSet);
}

export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
