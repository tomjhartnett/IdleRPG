import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

type StatKey = 'Strength' | 'Agility' | 'Intellect' | 'Spirit' | 'Stamina' | 'Crit' | 'Dodge' | 'Armor';

/**
 * What a prestige option actually does. Every field maps onto a channel that already
 * exists in the game. All values are fractions (0.10 = +10%).
 */
export interface PrestigeEffect {
  /** Percent bonus to a stat (Stamina doubles as max HP, Crit/Dodge scale their rating). */
  stats?: Partial<Record<StatKey, number>>;
  gold?: number;        // gold from every source
  xp?: number;          // XP from monsters
  relicXp?: number;     // XP gained by relics
  smithCost?: number;   // discount on reinforcement cost
  rareDrop?: number;    // rare drop chance
  critDmg?: number;     // critical damage
  setTokens?: number;   // set tokens from bosses
}

export interface PrestigeOption {
  id: string;
  name: string;
  description: string;
  effect: PrestigeEffect;
}

export type PrestigeTier = PrestigeOption[];

export interface PrestigePath {
  id: string;
  name: string;
  description: string;
  xpSpent: number;              // XP spent on this path
  xpToNext: number;             // XP needed for next tier
  tierIndex: number;            // 0-3 (0 = not yet tier1)
  selectedOptions: string[];    // length == tierIndex, storing chosen option IDs
  tiers: [PrestigeTier, PrestigeTier, PrestigeTier];
}

export type PrestigeTotals = Required<Omit<PrestigeEffect, 'stats'>>;

/** Share of spent XP returned when a path is respecced. */
export const PRESTIGE_RESPEC_REFUND = 0.75;

function opt(id: string, name: string, description: string, effect: PrestigeEffect): PrestigeOption {
  return { id, name, description, effect };
}

function createPaths(): PrestigePath[] {
  const base = () => ({ xpSpent: 0, xpToNext: 100, tierIndex: 0, selectedOptions: [] as string[] });
  return [
    {
      ...base(), id: 'blademaster', name: 'Blademaster', description: 'Burst-damage specialist',
      tiers: [
        [
          opt('bm11', '+10% Crit Damage', 'Critical hits deal 10% more damage.', { critDmg: 0.10 }),
          opt('bm12', '+5% Strength', 'Increase Strength by 5%.', { stats: { Strength: 0.05 } }),
          opt('bm13', '-10% Smith Cost', 'Smithing upgrades cost 10% less.', { smithCost: 0.10 })
        ],
        [
          opt('bm21', '+10% Crit Rating', 'Increase your critical strike rating by 10%.', { stats: { Crit: 0.10 } }),
          opt('bm22', '+10% Strength', 'Increase Strength by 10%.', { stats: { Strength: 0.10 } }),
          opt('bm23', '+8% Strength & Agility', 'Increase Strength and Agility by 8% each.', { stats: { Strength: 0.08, Agility: 0.08 } })
        ],
        [
          opt('bm31', '+20% Crit Damage', 'Critical hits deal 20% more damage.', { critDmg: 0.20 }),
          opt('bm32', '+20% Crit Rating', 'Increase your critical strike rating by 20%.', { stats: { Crit: 0.20 } }),
          opt('bm33', '+12% Strength & Agility', 'Increase Strength and Agility by 12% each.', { stats: { Strength: 0.12, Agility: 0.12 } })
        ]
      ]
    },
    {
      ...base(), id: 'juggernaut', name: 'Juggernaut', description: 'Endurance & defense',
      tiers: [
        [
          opt('jg11', '+10% Max HP', 'Increase Stamina, and so maximum health, by 10%.', { stats: { Stamina: 0.10 } }),
          opt('jg12', '+10% Armor', 'Increase Armor by 10%.', { stats: { Armor: 0.10 } }),
          opt('jg13', '+5% Stamina & Armor', 'Increase Stamina and Armor by 5% each.', { stats: { Stamina: 0.05, Armor: 0.05 } })
        ],
        [
          opt('jg21', '-10% Smith Cost', 'Smithing upgrades cost 10% less.', { smithCost: 0.10 }),
          opt('jg22', '+10% Gold', 'Earn 10% more gold from every source.', { gold: 0.10 }),
          opt('jg23', '+15% Armor', 'Increase Armor by 15%.', { stats: { Armor: 0.15 } })
        ],
        [
          opt('jg31', '+20% Armor', 'Increase Armor by 20%.', { stats: { Armor: 0.20 } }),
          opt('jg32', '+20% Max HP', 'Increase Stamina, and so maximum health, by 20%.', { stats: { Stamina: 0.20 } }),
          opt('jg33', '+10% Stamina & Armor', 'Increase Stamina and Armor by 10% each.', { stats: { Stamina: 0.10, Armor: 0.10 } })
        ]
      ]
    },
    {
      ...base(), id: 'arcanist', name: 'Arcanist', description: 'Spell-casting specialist',
      tiers: [
        [
          opt('ar11', '+10% Intellect', 'Increase Intellect by 10%.', { stats: { Intellect: 0.10 } }),
          opt('ar12', '+10% Spirit', 'Increase Spirit by 10%.', { stats: { Spirit: 0.10 } }),
          opt('ar13', '+10% Crit Rating', 'Increase your critical strike rating by 10%.', { stats: { Crit: 0.10 } })
        ],
        [
          opt('ar21', '+10% Relic XP', 'Relics gain 10% more XP.', { relicXp: 0.10 }),
          opt('ar22', '+15% Intellect', 'Increase Intellect by 15%.', { stats: { Intellect: 0.15 } }),
          opt('ar23', '+10% XP', 'Gain 10% more XP from monsters.', { xp: 0.10 })
        ],
        [
          opt('ar31', '+25% Intellect', 'Increase Intellect by 25%.', { stats: { Intellect: 0.25 } }),
          opt('ar32', '+25% Relic XP', 'Relics gain 25% more XP.', { relicXp: 0.25 }),
          opt('ar33', '+15% Intellect & Spirit', 'Increase Intellect and Spirit by 15% each.', { stats: { Intellect: 0.15, Spirit: 0.15 } })
        ]
      ]
    },
    {
      ...base(), id: 'stalker', name: 'Stalker', description: 'Stealth and evasion',
      tiers: [
        [
          opt('st11', '+10% Dodge Rating', 'Increase your dodge rating by 10%.', { stats: { Dodge: 0.10 } }),
          opt('st12', '+10% Agility', 'Increase Agility by 10%.', { stats: { Agility: 0.10 } }),
          opt('st13', '+10% Crit Rating', 'Increase your critical strike rating by 10%.', { stats: { Crit: 0.10 } })
        ],
        [
          opt('st21', '+20% Dodge Rating', 'Increase your dodge rating by 20%.', { stats: { Dodge: 0.20 } }),
          opt('st22', '+15% Agility', 'Increase Agility by 15%.', { stats: { Agility: 0.15 } }),
          opt('st23', '+10% Dodge & Crit Rating', 'Increase dodge and critical strike rating by 10% each.', { stats: { Dodge: 0.10, Crit: 0.10 } })
        ],
        [
          opt('st31', '+25% Crit Rating', 'Increase your critical strike rating by 25%.', { stats: { Crit: 0.25 } }),
          opt('st32', '+20% Agility', 'Increase Agility by 20%.', { stats: { Agility: 0.20 } }),
          opt('st33', '+25% Dodge Rating', 'Increase your dodge rating by 25%.', { stats: { Dodge: 0.25 } })
        ]
      ]
    },
    {
      ...base(), id: 'collector', name: 'Collector', description: 'Loot and resource focus',
      tiers: [
        [
          opt('co11', '+2% Rare Drop', 'Increase rare drop chance by 2%.', { rareDrop: 0.02 }),
          opt('co12', '+5% Gold', 'Gain 5% more gold from all sources.', { gold: 0.05 }),
          opt('co13', '+10% Set Tokens', 'Bosses award 10% more set tokens.', { setTokens: 0.10 })
        ],
        [
          opt('co21', '+3% Rare Drop', 'Increase rare drop chance by 3%.', { rareDrop: 0.03 }),
          opt('co22', '+10% XP', 'Gain 10% more XP from monsters.', { xp: 0.10 }),
          opt('co23', '+8% Relic XP', 'Relics gain 8% more XP.', { relicXp: 0.08 })
        ],
        [
          opt('co31', '+25% Set Tokens', 'Bosses award 25% more set tokens.', { setTokens: 0.25 }),
          opt('co32', '-15% Smith Cost', 'Smithing upgrades cost 15% less.', { smithCost: 0.15 }),
          opt('co33', '+15% Gold', 'Gain 15% more gold from all sources.', { gold: 0.15 })
        ]
      ]
    }
  ];
}

@Injectable({
  providedIn: 'root'
})
export class PrestigeService {
  // Total prestige XP earned (from all monster kills)
  private totalPrestigeXP: number = 0;

  /** Fires whenever tiers, choices or the XP pool change so bonuses can be recomputed. */
  private changedSubject = new Subject<void>();
  public changed$ = this.changedSubject.asObservable();

  // Total prestige XP spent across all paths
  private get totalSpent(): number {
    return this.paths.reduce((sum, p) => sum + p.xpSpent, 0);
  }

  // Available prestige XP to spend
  public get availableXP(): number {
    return this.totalPrestigeXP - this.totalSpent;
  }

  private paths: PrestigePath[] = createPaths();

  private currentPath?: PrestigePath;

  /** Return all paths */
  getPaths(): PrestigePath[] {
    return this.paths;
  }

  /** Get total prestige XP earned */
  getTotalPrestigeXP(): number {
    return this.totalPrestigeXP;
  }

  /** Get available (unspent) prestige XP */
  getAvailableXP(): number {
    return this.availableXP;
  }

  /** Return the currently selected path (or undefined) */
  getCurrentPath(): PrestigePath | undefined {
    return this.currentPath;
  }

  /** Choose which path to work on */
  selectPath(id: string): void {
    const p = this.paths.find(x => x.id === id);
    if (!p) return;
    this.currentPath = { ...p, selectedOptions: [...p.selectedOptions] };
  }

  /**
   * Award prestige XP (from monster kills)
   * This tracks total earned, not tied to any specific path
   */
  addXp(amount: number): void {
    this.totalPrestigeXP += amount;
  }

  /**
   * Spend prestige XP on a path to unlock a tier
   * Returns true if successful, false if not enough XP available
   */
  spendXpOnPath(pathId: string): boolean {
    const p = this.paths.find(x => x.id === pathId);
    if (!p) return false;

    if (this.availableXP < p.xpToNext) return false;
    if (p.tierIndex >= 3) return false;

    p.xpSpent += p.xpToNext;
    p.tierIndex++;
    p.xpToNext *= 2;

    if (this.currentPath && this.currentPath.id === pathId) {
      this.currentPath = { ...p, selectedOptions: [...p.selectedOptions] };
    }

    this.changedSubject.next();
    return true;
  }

  /**
   * Pick one option in the given tier (only if unlocked)
   * tierIdx in [0,1,2]
   */
  chooseOption(pathId: string, tierIdx: number, optionId: string): void {
    const p = this.paths.find(x => x.id === pathId);
    if (!p || p.tierIndex <= tierIdx) return;
    if (!p.tiers[tierIdx]?.some(o => o.id === optionId)) return;
    p.selectedOptions[tierIdx] = optionId;
    if (this.currentPath && this.currentPath.id === pathId) {
      this.currentPath.selectedOptions[tierIdx] = optionId;
    }
    this.changedSubject.next();
  }

  /** Clears your current path selection (go back to list) */
  deselectPath(): void {
    this.currentPath = undefined;
  }

  /** XP a respec of this path would hand back (75% of what was spent). */
  getRefundFor(pathId: string): number {
    const p = this.paths.find(x => x.id === pathId);
    return p ? Math.floor(p.xpSpent * PRESTIGE_RESPEC_REFUND) : 0;
  }

  /**
   * Respec a path: its tiers and choices are cleared and 75% of the XP spent on it
   * returns to the pool. The other 25% is lost.
   */
  resetPath(pathId: string): void {
    const p = this.paths.find(x => x.id === pathId);
    if (!p) return;

    const lost = p.xpSpent - this.getRefundFor(pathId);
    this.totalPrestigeXP -= lost;
    this.clearPath(p);
    this.changedSubject.next();
  }

  private clearPath(p: PrestigePath): void {
    p.xpSpent = 0;
    p.xpToNext = 100;
    p.tierIndex = 0;
    p.selectedOptions = [];

    if (this.currentPath && this.currentPath.id === p.id) {
      this.currentPath = { ...p, selectedOptions: [] };
    }
  }

  /** Respecs the selected path (75% refund) */
  resetProgress(): void {
    if (!this.currentPath) return;
    this.resetPath(this.currentPath.id);
  }

  /**
   * Wipe every path and the XP pool (new character). No refund logic: everything goes.
   */
  resetAll(): void {
    this.totalPrestigeXP = 0;
    this.paths.forEach(p => this.clearPath(p));
    this.currentPath = undefined;
    this.changedSubject.next();
  }

  /** Save/Load support */
  getSaveData(): any {
    return {
      totalPrestigeXP: this.totalPrestigeXP,
      paths: this.paths.map(p => ({
        id: p.id,
        xpSpent: p.xpSpent,
        xpToNext: p.xpToNext,
        tierIndex: p.tierIndex,
        selectedOptions: [...p.selectedOptions]
      })),
      currentPathId: this.currentPath?.id
    };
  }

  loadSaveData(data: any): void {
    if (!data) return;

    this.totalPrestigeXP = data.totalPrestigeXP || 0;

    if (data.paths) {
      data.paths.forEach((savedPath: any) => {
        const p = this.paths.find(x => x.id === savedPath.id);
        if (p) {
          p.xpSpent = savedPath.xpSpent || 0;
          p.xpToNext = savedPath.xpToNext || 100;
          p.tierIndex = savedPath.tierIndex || 0;
          p.selectedOptions = savedPath.selectedOptions || [];
        }
      });
    }

    if (data.currentPathId) {
      this.selectPath(data.currentPathId);
    }
    this.changedSubject.next();
  }

  /** The chosen options (one per unlocked tier) across every path. */
  getSelectedOptions(): PrestigeOption[] {
    const chosen: PrestigeOption[] = [];
    for (const path of this.paths) {
      path.selectedOptions.forEach((id, tierIdx) => {
        if (tierIdx >= path.tierIndex) return;
        const o = path.tiers[tierIdx]?.find(x => x.id === id);
        if (o) chosen.push(o);
      });
    }
    return chosen;
  }

  /** Summed non-stat effects of every chosen option. */
  getTotals(): PrestigeTotals {
    const t: PrestigeTotals = { gold: 0, xp: 0, relicXp: 0, smithCost: 0, rareDrop: 0, critDmg: 0, setTokens: 0 };
    for (const o of this.getSelectedOptions()) {
      for (const k of Object.keys(t) as (keyof PrestigeTotals)[]) {
        t[k] += o.effect[k] ?? 0;
      }
    }
    return t;
  }

  /** Smithing cost multiplier, e.g. 0.85 for -15%. Never below 0.25. */
  get smithCostMultiplier(): number {
    return Math.max(0.25, 1 - this.getTotals().smithCost);
  }

  /**
   * Stat bonuses of every chosen option, in the format of Player.prestigeBonuses.
   * Unchosen options and locked tiers contribute nothing.
   */
  calculatePrestigeBonuses(): Partial<Record<string, {flat: number, percent: number}>> {
    const bonuses: Partial<Record<string, {flat: number, percent: number}>> = {};
    for (const o of this.getSelectedOptions()) {
      for (const [stat, pct] of Object.entries(o.effect.stats ?? {})) {
        this.accumulateBonus(bonuses, stat, 0, pct as number);
      }
    }
    return bonuses;
  }

  private accumulateBonus(
    map: Partial<Record<string, {flat: number, percent: number}>>,
    key: string,
    flat: number,
    percent: number
  ): void {
    const prev = map[key] || {flat: 0, percent: 0};
    map[key] = {
      flat: prev.flat + flat,
      percent: prev.percent + percent
    };
  }
}
