import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { LootFeedEntry, LootFeedService } from '../../services/loot-feed.service';
import { assetUrl } from '../../data/art';
import { LootOutcome } from '../../services/game-events.service';

export const OUTCOME_LABELS: Record<LootOutcome, string> = {
  equipped: 'Equipped',
  discarded: 'Discarded: worse',
  absorbed: 'Absorbed',
  vaulted: 'Vaulted',
  pending: 'Waiting'
};

/** Compact list of recent drops plus a short banner for jackpot drops. */
@Component({
    selector: 'app-loot-feed',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './loot-feed.component.html',
    styleUrls: ['./loot-feed.component.css'],
    standalone: false
})
export class LootFeedComponent implements OnDestroy {
  static readonly SHOWN = 8;
  static readonly BANNER_MS = 4000;
  entries: LootFeedEntry[] = [];
  banner: LootFeedEntry | null = null;
  private bannerTimer: any = null;
  private subs = new Subscription();

  constructor(feed: LootFeedService, private cdr: ChangeDetectorRef) {
    this.subs.add(feed.entries$.subscribe(e => { this.entries = e.slice(0, LootFeedComponent.SHOWN); this.cdr.markForCheck(); }));
    this.subs.add(feed.jackpot$.subscribe(e => this.showBanner(e)));
  }

  private showBanner(e: LootFeedEntry): void {
    this.banner = e;
    this.cdr.markForCheck();
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => { this.banner = null; this.cdr.markForCheck(); }, LootFeedComponent.BANNER_MS);
  }

  icon(e: LootFeedEntry): string { return assetUrl(e.item.iconPath!); }
  label(o: LootOutcome, e?: LootFeedEntry): string {
    // A positive delta with a discard means the slot rule (e.g. main hand needs a clear DPS gain) held it back.
    if (e && o === 'discarded' && (e.upgradeDelta ?? 0) > 0) return 'Discarded: gain too small to auto-equip';
    return OUTCOME_LABELS[o];
  }
  color(e: LootFeedEntry): string {
    return e.item.setId ? 'var(--rarity-set)' : `var(--rarity-${(e.item.rarity || 'Common').toLowerCase()})`;
  }
  delta(e: LootFeedEntry): string {
    const d = e.upgradeDelta;
    if (d === undefined || !isFinite(d) || d === 0) return '';
    return (d > 0 ? '+' : '') + (Math.abs(d) >= 100 ? Math.round(d) : Math.round(d * 10) / 10);
  }
  trackAt(_: number, e: LootFeedEntry): number { return e.at; }

  ngOnDestroy(): void { clearTimeout(this.bannerTimer); this.subs.unsubscribe(); }
}
