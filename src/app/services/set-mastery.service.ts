import { Injectable, inject } from '@angular/core';
import { FeatureUnlockService } from './feature-unlock.service';
import { GameEventsService } from './game-events.service';
import { PlayerManagementService } from './player-management.service';
import { ITEM_SETS, MASTERY_BONUS_PER_LEVEL } from '../models/item-set.model';
import { SetVault, publishMastery } from '../models/set-vault.model';

/** Kills needed to go from level n to n+1: 100 * 1.2^n (level 5 after ~740 kills, level 20 after ~18,600). */
export function masteryXpForLevel(level: number): number {
  return Math.ceil(100 * Math.pow(1.2, Math.max(0, level)));
}

/** Add xp to a mastery record, carrying overflow across as many levels as it pays for. Returns levels gained. */
export function addMasteryXp(m: { level: number; xp: number }, amount: number): number {
  let gained = 0;
  m.xp += amount;
  while (m.xp >= masteryXpForLevel(m.level)) {
    m.xp -= masteryXpForLevel(m.level);
    m.level++;
    gained++;
  }
  return gained;
}

/** Bonus fraction for a mastery level (0.02 per level). */
export function masteryBonusFraction(level: number): number {
  return MASTERY_BONUS_PER_LEVEL * Math.max(0, level);
}

/** The set id when all 6 pieces of one set are worn, else null. */
export function fullSetWorn(equipped: Map<string, { setId?: string } | null | undefined>): string | null {
  for (const set of ITEM_SETS) {
    if (set.slots.every(slot => equipped.get(slot)?.setId === set.id)) return set.id;
  }
  return null;
}

/**
 * Set mastery: every kill while a full 6-piece set is worn earns that set mastery xp (stored in the
 * set vault). Levels raise the set's bonuses 2% each via item-set.model's mastery lookup.
 */
@Injectable({ providedIn: 'root' })
export class SetMasteryService {
  constructor(private player: PlayerManagementService, events: GameEventsService) {
    this.sync();
    events.events$.subscribe(e => { if (e.type === 'kill') this.onKill(); });
  }

  private readonly featureUnlock: FeatureUnlockService | null = (() => {
    // Only "no injection context" (plain `new`) is expected; any other error is real and propagates.
    try { return inject(FeatureUnlockService, { optional: true }); }
    catch (e) { if (/NG0203/.test(String(e))) return null; throw e; }
  })();
  /** Mastery kills only count once Set Mastery is unlocked; earned levels always apply. */
  get unlocked(): boolean { return this.player.setMasteryUnlocked; }
  get unlockLevel(): number { return this.featureUnlock?.getUnlockLevel('setMastery') ?? 0; }

  private get vault(): SetVault { return this.player.setVault; }

  /** Publish the vault's levels to the bonus maths (the vault may have been replaced by a load). */
  sync(): void { publishMastery(this.vault); }

  get(setId: string): { level: number; xp: number; needed: number } {
    const m = this.vault.mastery?.[setId] ?? { level: 0, xp: 0 };
    return { level: m.level, xp: m.xp, needed: masteryXpForLevel(m.level) };
  }

  onKill(): void {
    if (!this.unlocked) return;
    const setId = fullSetWorn(this.player.player.inventorySet.slots);
    if (!setId) return;
    const v = this.vault;
    v.mastery = v.mastery ?? {};
    const m = (v.mastery[setId] = v.mastery[setId] ?? { level: 0, xp: 0 });
    if (addMasteryXp(m, 1) > 0) {
      publishMastery(v);
      this.player.updateAllBonuses();
    }
  }
}
