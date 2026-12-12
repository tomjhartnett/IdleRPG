import { trackByIndex } from '../track-by';
import { Component, DoCheck, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { Item } from '../../models/item.model';
import { creatureImageUrl, heroImageUrl } from '../../data/creature-art';
import { FxEvent, LOG_CAP, NewEventTracker, logLine } from '../combat-fx/combat-log';
import { BOSS_ATTEMPT_EVERY } from '../../engine/rewards';
import { rarityColor } from '../../pipes/rarity';

const FALLBACK_PORTRAIT = 'assets/images/monster_1.jfif';
/** A 1x1 transparent gif: the src of a failed portrait, so the css mark shows and no further request is made. */
const BLANK_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

interface Banner { text: string; icon: string; kind: 'levelup' | 'zone' | 'boss'; }

const RARITY_VAR: Record<string, string> = {
  Common: 'var(--rarity-common)', Uncommon: 'var(--rarity-uncommon)', Rare: 'var(--rarity-rare)',
  Epic: 'var(--rarity-epic)', Legendary: 'var(--rarity-legendary)', Mythic: 'var(--rarity-mythic)',
  Boss: 'var(--danger)'
};

@Component({
    selector: 'app-combat-display',
    templateUrl: './combat-display.component.html',
    styleUrls: ['./combat-display.component.css', './combat-display.filter.css', './combat-display.log.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class CombatDisplayComponent implements OnChanges, DoCheck, OnDestroy {
  readonly trackByIndex = trackByIndex;
  private cdr = inject(ChangeDetectorRef);
  /** Log lines shown: 8 normally, more on tall screens (same 900px breakpoint as the tall card css). */
  visibleLines = 8;
  private static readonly TALL_LINES = Math.min(18, LOG_CAP);
  private tallQuery: MediaQueryList | null = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(min-height: 900px)') : null;
  private onTallChange = (e: { matches: boolean }): void => {
    this.visibleLines = e.matches ? CombatDisplayComponent.TALL_LINES : 8;
    this.cdr.markForCheck();
  };
  constructor() {
    if (this.tallQuery) {
      this.onTallChange(this.tallQuery);
      this.tallQuery.addEventListener?.('change', this.onTallChange);
    }
  }
  @Input() playerName: string = '';
  /** Selected achievement title, shown under the name. */
  @Input() title: string | null = null;
  @Input() playerCurrentHP: number = 0;
  @Input() playerMaxHP: number = 0;
  @Input() playerCurrentMana: number = 0;
  @Input() playerMaxMana: number = 0;
  @Input() playerHealthPercentage: number = 0;
  @Input() playerManaPercentage: number = 0;
  @Input() playerLevel: number = 0;
  /** hero_warrior, hero_rogue or hero_mage. Another lane binds this once classes exist. */
  @Input() heroClassId: string = 'warrior';

  @Input() monsterName: string = '';
  @Input() monsterCurrentHP: number = 0;
  @Input() monsterMaxHP: number = 0;
  @Input() monsterHealthPercentage: number = 0;
  private static pct(cur: number, max: number): number {
    return max > 0 ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
  }
  /** Active status effect ids (burning, bleeding, poisoned, shielded, weakened, frozen, hasted). The parent binds these once the engine exposes them. */
  @Input() playerStatuses: readonly string[] = [];
  @Input() monsterStatuses: readonly string[] = [];
  statusIcon(id: string): string { return "assets/gen/abilities/sts_" + id + ".webp"; }
  trackStatus(_: number, id: string): string { return id; }
  /** Bars animate transform (compositor) instead of width (layout). */
  barScale(pct: number): string { return "scaleX(" + (pct / 100) + ")"; }
  get playerHpPct(): number { return CombatDisplayComponent.pct(this.playerCurrentHP, this.playerMaxHP); }
  get playerManaPct(): number { return CombatDisplayComponent.pct(this.playerCurrentMana, this.playerMaxMana); }
  get monsterHpPct(): number { return CombatDisplayComponent.pct(this.monsterCurrentHP, this.monsterMaxHP); }
  @Input() monsterLevel: string | number = 0;
  /** Kept for compatibility; the portrait now comes from the creature name. */
  @Input() monsterImage: string = '';
  @Input() monsterBorderColor: string = '#000000';
  @Input() monsterRarity: string = 'Common';

  /** Combat events, oldest first. `source` names the side that was hit. */
  @Input() events: FxEvent[] = [];

  @Input() phase: string = 'fighting';
  @Input() recoveryRemaining: number = 0;
  @Input() isBossGated: boolean = false;
  @Input() gateBossName: string = '';
  @Input() gateLevel: number = 0;
  @Input() zoneName: string = '';
  @Input() lastBossClear: { level: number } | null = null;

  @Input() rewardItem: Item | null | undefined = null;
  @Input() combatActive: boolean = true;
  @Input() showPercents: boolean = false;

  @Output() equipClicked = new EventEmitter<void>();
  @Output() discardClicked = new EventEmitter<void>();
  @Output() retryClicked = new EventEmitter<void>();

  readonly bossAttemptEvery = BOSS_ATTEMPT_EVERY;
  log: string[] = [];
  banner: Banner | null = null;
  lootKey = 0;
  private tracker = new NewEventTracker();
  private bannerTimer: any = null;
  private lastEvents: FxEvent[] | null = null;
  private lastEventsLen = 0;
  private prevLevel = 0;
  private prevZone = '';
  private prevClear: object | null = null;

  get heroImage(): string { return heroImageUrl(this.heroClassId); }
  /**
   * fu-270: the monster portrait's load state, keyed to the src it was set for. It resets to 'loading' when the
   * creature art changes (a new fight against another monster) and is drawn with class bindings, so it does not
   * depend on a hand-edited classList or on the img being re-created per src (the @for that logged NG0956).
   */
  portraitState: 'loading' | 'loaded' | 'error' = 'loading';
  private portraitKey = '';
  private portraitFellBack = false;

  /** A load or error event counts only for the src currently shown (a late event of the previous art is ignored). */
  private currentPortraitEvent(ev: Event): boolean {
    return (ev.target as HTMLImageElement).getAttribute('src') === this.monsterPortrait;
  }

  onPortraitLoad(ev: Event): void {
    if (this.portraitState === 'error' || !this.currentPortraitEvent(ev)) return;
    this.portraitState = 'loaded';
    this.cdr.markForCheck();
  }

  /** One-shot: the first error swaps in the old monster art; a second one shows the failed mark and stops. */
  onPortraitError(ev: Event): void {
    if (this.portraitState === 'error' || !this.currentPortraitEvent(ev)) return;
    if (this.portraitFellBack) this.portraitState = 'error';
    else { this.portraitFellBack = true; this.portraitState = 'loading'; }
    this.cdr.markForCheck();
  }

  isDivider(line: string): boolean { return line.startsWith('— '); }

  /** The src shown: the creature art, then the old monster art after one error, then an empty pixel behind the failed mark. */
  get monsterPortrait(): string {
    if (this.portraitState === 'error') return BLANK_PIXEL;
    return this.portraitFellBack ? FALLBACK_PORTRAIT : creatureImageUrl(this.monsterName);
  }
  get isBoss(): boolean { return this.monsterRarity === 'Boss'; }
  get frameColor(): string { return RARITY_VAR[this.monsterRarity] ?? this.monsterBorderColor; }
  get recovering(): boolean { return this.phase === 'recovering'; }
  get visibleLog(): string[] { return this.log.slice(-this.visibleLines); }
  /** Newest line first: the log renders column-reverse so it stays pinned to the newest line. */
  get visibleLogNewestFirst(): string[] { return this.visibleLog.slice().reverse(); }
  get rewardColor(): string { return this.rewardItem ? rarityColor(this.rewardItem) : 'transparent'; }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['playerLevel']) {
      if (this.prevLevel > 0 && this.playerLevel > this.prevLevel) {
        this.show({ text: `Level ${this.playerLevel}!`, icon: '', kind: 'levelup' });
      }
      this.prevLevel = this.playerLevel;
    }
    if (changes['zoneName']) {
      if (this.prevZone && this.zoneName && this.zoneName !== this.prevZone) {
        this.show({ text: this.zoneName, icon: 'assets/gen/ui/ui_zones.webp', kind: 'zone' });
      }
      this.prevZone = this.zoneName;
    }
    if (changes['lastBossClear']) {
      if (this.prevClear !== null && this.lastBossClear && this.lastBossClear !== this.prevClear) {
        this.show({ text: `Boss defeated! Level ${this.lastBossClear.level} unlocked`, icon: 'assets/gen/ui/ui_boss.webp', kind: 'boss' });
      }
      this.prevClear = this.lastBossClear;
    }
    if (changes['rewardItem'] && this.rewardItem) this.lootKey++;
  }

  ngDoCheck(): void {
    // fu-270: new creature art restarts the portrait's load state (replaces the per-src @for that logged NG0956).
    const art = creatureImageUrl(this.monsterName);
    if (art !== this.portraitKey) {
      this.portraitKey = art;
      this.portraitFellBack = false;
      this.portraitState = 'loading';
      this.cdr.markForCheck();
    }
    // The manager swaps in a fresh, shorter events array at each fight start: mark it in the log.
    const list = this.events;
    if (list !== this.lastEvents) {
      const reset = this.lastEvents !== null && list.length < this.lastEventsLen;
      this.lastEvents = list;
      if (reset) {
        this.log.push(`— New fight: ${this.monsterName || 'Monster'} —`);
        this.cdr.markForCheck();
      }
    }
    this.lastEventsLen = list.length;
    const fresh = this.tracker.take(this.events);
    if (!fresh.length) return;
    // OnPush: the parent mutates `events` in place (same array reference), so no input change marks this view.
    // ngDoCheck runs whenever the parent is checked; mark dirty only when new events arrived (the log and the
    // floating-text children read them).
    this.cdr.markForCheck();
    // the engine flags the killing hit (killed), so the kill tag follows the event, not the monster's HP
    for (const e of fresh) {
      const line = logLine(e, this.monsterName || 'Monster', e.killed === true);
      if (line) this.log.push(line);
    }
    if (this.log.length > LOG_CAP) this.log = this.log.slice(-LOG_CAP);
  }

  private show(b: Banner): void {
    this.banner = b;
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => { this.banner = null; this.cdr.markForCheck(); }, 2600);
  }

  ngOnDestroy(): void {
    clearTimeout(this.bannerTimer);
    this.tallQuery?.removeEventListener?.('change', this.onTallChange);
  }

  equip(): void {
    this.equipClicked.emit();
  }

  discardForSkill(): void {
    this.discardClicked.emit();
  }

  retry(): void {
    this.retryClicked.emit();
  }
}
