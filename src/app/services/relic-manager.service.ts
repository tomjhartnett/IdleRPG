import { Injectable, Optional, inject } from '@angular/core';
import { FeatureUnlockService } from './feature-unlock.service';
import {BehaviorSubject, Observable, Subject} from "rxjs";
import {PrestigeService} from "./prestige.service";
import {GameEventsService} from "./game-events.service";

export interface Relic {
  id: string;
  name: string;
  level: number;
  xp: number;
  xpToNext: number;
  /** key of the stat or effect this relic modifies */
  effectKey: 'Crit' | 'Armor' | 'Strength' | 'Dodge' | 'Gold' | 'EXP' |
    'Rebirth' | 'CritDmg' | 'AtkSpeed' | 'MaxHP' | 'DR' |
    'Spirit' | 'Stamina' | 'RareDrop' | 'DPS';
  /** per‑level increment (flat or percent) */
  perLevel: number;
  /** display label for that effect */
  effectLabel: string;
  ascended: boolean;
  /** Awakening level: each one adds +20% to this relic's bonus. Absent = 0. */
  awakening?: number;
}

/** Bonus gained per awakening level. */
export const AWAKEN_BONUS_PER_LEVEL = 0.2;
/** Reforge rank at which the second relic slot opens. */
export const SECOND_SLOT_REFORGE_RANK = 3;
/** Relic materials for awakening level n+1 (n = current level): 5 * 1.5^n, rounded up. */
export function awakenCost(currentLevel: number): number {
  return Math.ceil(5 * Math.pow(1.5, currentLevel));
}
/** Multiplier on a relic's bonus from its awakening. */
export function awakenMultiplier(r: { awakening?: number }): number {
  return 1 + AWAKEN_BONUS_PER_LEVEL * (r.awakening ?? 0);
}

@Injectable({
  providedIn: 'root'
})
export class RelicManagerService {
  private relics: Relic[];
  private relics$: BehaviorSubject<Relic[]>;
  private equippedId: string | null = null;
  private equipped$ = new BehaviorSubject<string | null>(this.equippedId);
  private equippedId2: string | null = null;
  private equipped2$ = new BehaviorSubject<string | null>(null);
  private materials = 0;
  private highestReforgeRank = 0;
  private ascendedSubject = new Subject<Relic>();
  public ascended$: Observable<Relic> = this.ascendedSubject.asObservable();
  /** Fires on relic level-up, equip and ascend, so stat bonuses can be recomputed. */
  private changedSubject = new Subject<void>();
  public changed$: Observable<void> = this.changedSubject.asObservable();

  /** Feature gate. Outside Angular DI (plain `new` in specs) there is no gate, so awakening counts as unlocked. */
  private readonly featureUnlock: FeatureUnlockService | null = (() => {
    // Only "no injection context" (plain `new`) is expected; any other error is real and propagates.
    try { return inject(FeatureUnlockService, { optional: true }); }
    catch (e) { if (/NG0203/.test(String(e))) return null; throw e; }
  })();
  get awakeningUnlocked(): boolean { return !this.featureUnlock || this.featureUnlock.isUnlocked('awakening'); }
  get awakeningUnlockLevel(): number { return this.featureUnlock?.getUnlockLevel('awakening') ?? 0; }

  constructor(private prestige: PrestigeService = new PrestigeService(), @Optional() private events?: GameEventsService) {
    this.relics = RelicManagerService.createDefaultRelics();
    this.relics$ = new BehaviorSubject<Relic[]>([...this.relics]);
  }

  /**
   * A fresh, unlevelled set of relics.
   *
   * Extracted from the constructor so resetRelics() can rebuild them. This service is
   * providedIn:'root', so without an explicit reset a new character inherited the
   * previous character's relic levels, XP and ascensions.
   */
  private static createDefaultRelics(): Relic[] {
    // xpToNext for level 1: Math.round(10 * 1^1.4) = 10
    const initialXpToNext = 10;

    return [
      {
        id: 'r1', name: 'Totem of Precision', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'Crit', perLevel: 0.10, effectLabel: '% Crit Chance', ascended: false, awakening: 0
      },
      {
        id: 'r2', name: 'Idol of Fortitude', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'Armor', perLevel: 0.10, effectLabel: '% Armor', ascended: false, awakening: 0
      },
      {
        id: 'r3', name: 'Sunstone Relic', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'Strength', perLevel: 0.5, effectLabel: 'Strength', ascended: false, awakening: 0
      },
      {
        id: 'r4', name: 'Moonlace Charm', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'Dodge', perLevel: 0.10, effectLabel: '% Dodge Chance', ascended: false, awakening: 0
      },
      {
        id: 'r5', name: 'Greed Coin', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'Gold', perLevel: 0.5, effectLabel: '% Gold/Kill', ascended: false, awakening: 0
      },
      {
        id: 'r8', name: 'Scroll of Learning', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'EXP', perLevel: 0.10, effectLabel: '% EXP Gain', ascended: false, awakening: 0
      },
      {
        id: 'r9', name: 'Phoenix Feather', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'Rebirth', perLevel: 0.2, effectLabel: 'Level on Rebirth', ascended: false, awakening: 0
      },
      {
        id: 'r10', name: 'Ember Crest', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'CritDmg', perLevel: 0.20, effectLabel: '% Crit Damage', ascended: false, awakening: 0
      },
      {
        id: 'r11', name: 'Keystone of Swiftness', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'AtkSpeed', perLevel: 0.001, effectLabel: 's Attack Speed', ascended: false, awakening: 0
      },
      {
        id: 'r12', name: 'Vial of Vitality', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'MaxHP', perLevel: 0.10, effectLabel: '% Max HP', ascended: false, awakening: 0
      },
      {
        id: 'r13', name: 'Shard of Shielding', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'DR', perLevel: 0.10, effectLabel: '% Damage Reduction', ascended: false, awakening: 0
      },
      {
        id: 'r14', name: 'Seal of Essence', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'Spirit', perLevel: 0.5, effectLabel: 'Spirit', ascended: false, awakening: 0
      },
      {
        id: 'r15', name: 'Banner of Titans', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'Stamina', perLevel: 0.10, effectLabel: '% Stamina', ascended: false, awakening: 0
      },
      {
        id: 'r16', name: 'Codex of Fortune', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'RareDrop', perLevel: 0.05, effectLabel: '% Rare Drop', ascended: false, awakening: 0
      },
      {
        id: 'r20', name: 'Keystone of Mastery', level: 1, xp: 0, xpToNext: initialXpToNext,
        effectKey: 'DPS', perLevel: 0.10, effectLabel: '% DPS', ascended: false, awakening: 0
      },
    ];
  }

  /** Wipe all relic progress. Called when loading a slot that has none. */
  resetRelics(): void {
    this.relics = RelicManagerService.createDefaultRelics();
    this.equippedId = null;
    this.equippedId2 = null;
    this.materials = 0;
    this.highestReforgeRank = 0;
    this.relics$.next([...this.relics]);
    this.equipped$.next(null);
    this.equipped2$.next(null);
    this.changedSubject.next();
  }

  /** XP required for next level */
  private getXpToNext(level: number): number {
    // 1) if we're still at or below 50, just use old formula
    if (level <= 50) {
      return Math.round(10 * Math.pow(level, 1.4));
    }

    // 2) for 50<lvl<=100, linearly map [50→100] to [50→300]:
    //    mapped = 50 + (lvl − 50) * (300 − 50)/(100 − 50)
    let mapped = 50 + (level - 50) * (300 - 50) / 50;

    // 3) cap at 300 so that beyond lvl 100 we stay at that late‑game curve
    mapped = Math.min(mapped, 300);

    // 4) feed the “virtual level” into your old exponent
    return Math.round(10 * Math.pow(mapped, 1.4));
  }

  /** returns the currently‐equipped relic's ID (or null) */
  getEquippedSync(): string | null {
    return this.equippedId;
  }

  /** Get relics array synchronously (for saving) */
  getRelicsSync(): Relic[] {
    return [...this.relics];
  }

  /** Get live list of all relics */
  getRelics(): Observable<Relic[]> {
    return this.relics$.asObservable();
  }

  /** Currently equipped relic ID (or null) */
  getEquipped(): Observable<string | null> {
    return this.equipped$.asObservable();
  }

  getEquipped2Sync(): string | null { return this.equippedId2; }
  getEquipped2(): Observable<string | null> { return this.equipped2$.asObservable(); }

  get relicMaterials(): number { return this.materials; }
  get highestReforgeRankSeen(): number { return this.highestReforgeRank; }
  get secondSlotUnlocked(): boolean { return this.highestReforgeRank >= SECOND_SLOT_REFORGE_RANK; }

  /** Record a main-hand reforge rank; the highest ever seen gates the second slot. */
  noteReforgeRank(rank: number): void {
    if (rank > this.highestReforgeRank) {
      this.highestReforgeRank = rank;
      this.changedSubject.next();
    }
  }

  /** Restore saved progress (materials, rank) without firing per-field events. */
  restoreExtras(materials: number, highestReforgeRank: number): void {
    this.materials = Math.max(0, materials || 0);
    this.highestReforgeRank = Math.max(0, highestReforgeRank || 0);
  }

  addMaterials(n: number): void {
    if (n > 0) this.materials += n;
  }

  /** Materials needed for this relic's next awakening. */
  nextAwakenCost(id: string): number {
    const r = this.relics.find(x => x.id === id);
    return awakenCost(r?.awakening ?? 0);
  }

  canAwaken(id: string): boolean {
    const r = this.relics.find(x => x.id === id);
    return this.awakeningUnlocked && !!r && r.ascended && this.materials >= awakenCost(r.awakening ?? 0);
  }

  /** Awaken an ascended relic: spends materials, +20% to its bonus. */
  awaken(id: string): boolean {
    const r = this.relics.find(x => x.id === id);
    if (!this.awakeningUnlocked || !r || !r.ascended) return false;
    const cost = awakenCost(r.awakening ?? 0);
    if (this.materials < cost) return false;
    this.materials -= cost;
    r.awakening = (r.awakening ?? 0) + 1;
    this.relics$.next([...this.relics]);
    this.changedSubject.next();
    return true;
  }

  /** Equip a relic into slot 1 (or slot 2 once unlocked). Ascended relics can't be equipped. */
  equipRelic(id: string, slot: 1 | 2 = 1) {
    const relic = this.relics.find(r => r.id === id);
    if (!relic || relic.ascended) return;
    if (slot === 2) {
      if (!this.secondSlotUnlocked) return;
      if (this.equippedId === id) this.equippedId = null;
      this.equippedId2 = id;
    } else {
      if (this.equippedId2 === id) this.equippedId2 = null;
      this.equippedId = id;
    }
    this.equipped$.next(this.equippedId);
    this.equipped2$.next(this.equippedId2);
    this.changedSubject.next();
  }

  /** Clear the relic from whichever slot holds it. XP is kept; an id that is not equipped is a no-op. */
  unequipRelic(id: string) {
    let changed = false;
    if (this.equippedId === id) { this.equippedId = null; changed = true; }
    if (this.equippedId2 === id) { this.equippedId2 = null; changed = true; }
    if (!changed) return;
    this.equipped$.next(this.equippedId);
    this.equipped2$.next(this.equippedId2);
    this.changedSubject.next();
  }

  /** Relics whose bonus is live: every ascended one plus those in the equip slots. */
  getActiveRelics(): Relic[] {
    return this.relics.filter(r => r.ascended || r.id === this.equippedId || r.id === this.equippedId2);
  }

  /** Sum of all +EXP% from ascended or equipped relics */
  get totalExpBonusPercent(): number {
    return this.getActiveRelics()
      .reduce((sum, r) => {
        if (r.id === 'r8') {
          // Scroll of Learning: +0.10% EXP per level → 0.001 * level
          return sum + 0.001 * r.level * awakenMultiplier(r);
        }
        return sum;
      }, 0);
  }

  /** Sum of all –AttackSpeed from ascended or equipped relics */
  get totalSpeedReduction(): number {
    return this.getActiveRelics()
      .reduce((sum, r) => {
        if (r.id === 'r11') {
          // Keystone of Swiftness: –0.001s per level
          return sum + 0.001 * r.level * awakenMultiplier(r);
        }
        return sum;
      }, 0);
  }

  /**
   * Phoenix Feather: +1 rebirth level for each 5 relic levels
   */
  get totalRebirthBonus(): number {
    return this.getActiveRelics()
      .filter(r => r.id === 'r9')
      .reduce((sum, r) => sum + r.level * awakenMultiplier(r), 0);
  }

  /**
   * Greed Coin (r5): +0.05% gold per kill per level
   * returns as a fraction (e.g. 0.001 × level)
   */
  get totalGoldBonus(): number {
    return this.getActiveRelics()
      .filter(r => r.id === 'r5')
      .reduce((sum, r) => sum + (0.005 * r.level * awakenMultiplier(r)), 0);
  }

  /**
   * Sum of all +Rare‑Drop% from Codex of Fortune (r16), as a fraction.
   * +0.05% per level → 0.0005 × level
   */
  get totalRareDropBonus(): number {
    return this.getActiveRelics()
      .filter(r => r.id === 'r16')
      .reduce((sum, r) => sum + (0.0005 * r.level * awakenMultiplier(r)), 0) + this.prestige.getTotals().rareDrop;
  }

  get totalCritDmgBonus(): number {
    return this.getActiveRelics()
      .filter(r => r.id === 'r10')
      .reduce((sum, r) => sum + 0.002 * r.level * awakenMultiplier(r), 0) + this.prestige.getTotals().critDmg;
  }

  addExp(amount: number) {
    // 1) Determine which relics get XP
    const targets = this.getActiveRelics();
    let ascendedRelic: Relic | null = null;
    const hadSelection = !!this.equippedId;
    const had2 = !!this.equippedId2;
    let freed2 = false;
    const xpGain = amount * (1 + this.prestige.getTotals().relicXp);
    let leveled = false;

    // 2) Award XP & handle level‑ups/ascension
    for (const relic of targets) {
      relic.xp += xpGain;

      while (relic.xp >= relic.xpToNext) {
        relic.xp -= relic.xpToNext;
        relic.level++;
        leveled = true;
        relic.xpToNext = this.getXpToNext(relic.level);

        if (relic.level === 50 && !relic.ascended) {
          relic.ascended = true;
          ascendedRelic = relic;
          // free the slot so we can auto‑select another
          if (this.equippedId === relic.id) this.equippedId = null;
          if (this.equippedId2 === relic.id) { this.equippedId2 = null; freed2 = true; }
        }
      }
    }

    // 3) Emit the updated relic list
    this.relics$.next([...this.relics]);

    // 4) Auto‑equip logic:
    //    If you had NO relic selected, or if your equipped one just ascended,
    //    pick the *first* relic in the list that is still un‑ascended.
    if (!hadSelection || !!ascendedRelic) {
      const nextFree = this.relics.find(r => !r.ascended && r.id !== this.equippedId2);
      this.equippedId = nextFree?.id ?? null;
      this.equipped$.next(this.equippedId);
    }
    if (freed2 && had2 && this.secondSlotUnlocked) {
      const nextFree2 = this.relics.find(r => !r.ascended && r.id !== this.equippedId);
      this.equippedId2 = nextFree2?.id ?? null;
    }
    if (freed2) this.equipped2$.next(this.equippedId2);

    // 5) Notify ascension (flash) if any
    if (ascendedRelic) {
      this.ascendedSubject.next(ascendedRelic);
      this.events?.emit({ type: 'relicAscended', id: ascendedRelic.id });
    }

    // 6) Anything that changes a relic's level or the equipped set needs a bonus recompute
    if (leveled || ascendedRelic || freed2 || !hadSelection) {
      this.changedSubject.next();
    }
  }
}
