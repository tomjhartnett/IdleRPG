import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { GameEventsService } from './game-events.service';
import { PlayerManagementService } from './player-management.service';
import { RelicManagerService } from './relic-manager.service';
import { Bounty, applyEvent, generateBounty, isComplete, isThreshold, normalizeBounty, readyTiers, rewardFor, localDateKey, zoneForLevel } from '../models/bounty.model';
import { random } from '../utils/rng';

export const ACTIVE_BOUNTIES = 3;

@Injectable({ providedIn: 'root' })
export class BountyService {
  bounties: Bounty[] = [];
  daily: Bounty | null = null;
  dailyDate = '';
  /** Injectable for tests. */
  now: () => Date = () => new Date();
  rng: () => number = random;
  readonly changed$ = new BehaviorSubject<void>(undefined);

  constructor(
    events: GameEventsService,
    private player: PlayerManagementService,
    private relics: RelicManagerService,
  ) {
    events.events$.subscribe(e => {
      let changed = false;
      for (const b of this.all) changed = applyEvent(b, e) || changed;
      if (changed) this.changed$.next();
    });
    this.fill();
  }

  get all(): Bounty[] { return this.daily ? [...this.bounties, this.daily] : this.bounties; }
  get playerLevel(): number { return this.player.player?.level ?? 1; }
  get today(): string { return localDateKey(this.now()); }
  get claimable(): Bounty[] { return this.all.filter(b => isComplete(b)); }
  get claimableCount(): number { return this.claimable.length; }
  /** Total ready tiers across all bounties. */
  get readyTierCount(): number { return this.all.reduce((n, b) => n + readyTiers(b), 0); }

  /** Ensure 3 active bounties and a daily for today. Cheap; call periodically. */
  fill(): void {
    const level = this.playerLevel;
    const zoneId = zoneForLevel(level).id;
    while (this.bounties.length < ACTIVE_BOUNTIES) {
      this.bounties.push(generateBounty({ level, zoneId, rng: this.rng, avoid: this.bounties.map(b => b.kind) }));
    }
    if (!this.daily || this.dailyDate !== this.today) {
      this.dailyDate = this.today;
      this.daily = generateBounty({ level, zoneId, rng: this.rng, daily: true });
    }
    this.changed$.next();
  }

  /** Milliseconds until local midnight, when the daily refreshes. */
  msUntilRefresh(): number {
    const n = this.now();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).getTime() - n.getTime();
  }

  /**
   * Pays every completed tier at once (per-tier reward x tiers). The bounty stays and keeps counting:
   * count kinds subtract the paid tiers from progress (remainder carries over); level kinds record
   * tiersClaimed so the next threshold continues from the next tier. Reroll swaps it for a new bounty.
   */
  claim(id: string): boolean {
    const b = this.all.find(x => x.id === id);
    const tiers = b ? readyTiers(b) : 0;
    if (!b || tiers < 1) return false;
    // update state first so the reward can only pay once
    if (isThreshold(b.kind)) b.tiersClaimed = (b.tiersClaimed ?? 0) + tiers;
    else b.progress -= tiers * b.target;
    const r = rewardFor(b, tiers);
    if (r.gold) this.player.addGold(r.gold);
    if (r.credits) this.player.awardResearchCredits(r.credits);
    if (r.setTokens) this.player.awardSetTokens(r.setTokens);
    if (r.relicExp) this.relics.addExp(r.relicExp);
    this.changed$.next();
    return true;
  }

  canReroll(id: string): boolean {
    const b = this.all.find(x => x.id === id);
    return !!b && !isComplete(b) && b.rerolledOn !== this.today;
  }

  reroll(id: string): boolean {
    if (!this.canReroll(id)) return false;
    const b = this.all.find(x => x.id === id)!;
    const others = this.bounties.filter(x => x !== b).map(x => x.kind);
    const nb = generateBounty({ level: this.playerLevel, zoneId: zoneForLevel(this.playerLevel).id, rng: this.rng, daily: b.daily, avoid: [...others, b.kind] });
    nb.rerolledOn = this.today;
    if (b.daily) this.daily = nb; else this.bounties[this.bounties.indexOf(b)] = nb;
    this.changed$.next();
    return true;
  }

  serialize(): object {
    return { bounties: this.bounties, daily: this.daily, dailyDate: this.dailyDate };
  }

  restore(data: any | undefined): void {
    this.bounties = Array.isArray(data?.bounties) ? data.bounties.map((b: Bounty) => normalizeBounty(b)) : [];
    this.daily = data?.daily ? { ...data.daily } : null;
    this.dailyDate = typeof data?.dailyDate === 'string' ? data.dailyDate : '';
    this.fill();
  }

  reset(): void {
    this.bounties = [];
    this.daily = null;
    this.dailyDate = '';
    this.fill();
  }
}
