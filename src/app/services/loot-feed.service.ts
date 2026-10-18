import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject, Subscription } from 'rxjs';
import { GameEventsService, LootItemInfo, LootOutcome } from './game-events.service';

export interface LootFeedEntry {
  item: LootItemInfo;
  outcome: LootOutcome;
  upgradeDelta?: number;
  jackpot: boolean;
  at: number;
}

const JACKPOT_RARITIES = ['Epic', 'Legendary', 'Mythic'];

/** Session buffer (not persisted) of the last 20 drops, with jackpot flags. */
@Injectable({ providedIn: 'root' })
export class LootFeedService implements OnDestroy {
  static readonly MAX_ENTRIES = 20;
  private readonly entries = new BehaviorSubject<LootFeedEntry[]>([]);
  private readonly jackpot = new Subject<LootFeedEntry>();
  /** Newest first. */
  readonly entries$: Observable<LootFeedEntry[]> = this.entries.asObservable();
  /** Fires for Epic-or-higher drops and set pieces. */
  readonly jackpot$: Observable<LootFeedEntry> = this.jackpot.asObservable();
  private sub: Subscription;

  constructor(events: GameEventsService) {
    this.sub = events.events$.subscribe(e => {
      if (e.type !== 'loot') return;
      const entry: LootFeedEntry = {
        item: e.item, outcome: e.outcome, upgradeDelta: e.upgradeDelta,
        jackpot: LootFeedService.isJackpot(e.item), at: Date.now()
      };
      this.entries.next([entry, ...this.entries.value].slice(0, LootFeedService.MAX_ENTRIES));
      if (entry.jackpot) this.jackpot.next(entry);
    });
  }

  static isJackpot(item: LootItemInfo): boolean {
    return !!item.setId || JACKPOT_RARITIES.includes(item.rarity);
  }

  // RWD-4: after a manual Equip/Discard, settle the newest pending row for this item.
  settlePending(name: string, level: number | undefined, outcome: LootOutcome): void {
    const list = this.entries.value;
    const i = list.findIndex(e => e.outcome === 'pending' && e.item.name === name && e.item.level === level);
    if (i < 0) return;
    const next = list.slice();
    next[i] = { ...list[i], outcome };
    this.entries.next(next);
  }

  get snapshot(): LootFeedEntry[] { return this.entries.value; }
  clear(): void { this.entries.next([]); }
  ngOnDestroy(): void { this.sub.unsubscribe(); }
}
