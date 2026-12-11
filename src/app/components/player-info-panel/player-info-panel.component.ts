import { trackByName, stableList } from '../track-by';
import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, HostListener, HostBinding, ChangeDetectionStrategy, ChangeDetectorRef, OnDestroy, OnInit } from '@angular/core';
import { Item } from '../../models/item.model';
import { Subscription } from 'rxjs';
import { LootFeedService } from '../../services/loot-feed.service';
import { OUTCOME_LABELS } from '../loot-feed/loot-feed.component';

/** Raw item fields that a save-loaded plain object may carry instead of the class getters. */
interface RawItemFields {
  armor?: unknown; _armor?: unknown;
  minDamage?: unknown; maxDamage?: unknown; _minDamage?: unknown; _maxDamage?: unknown;
  powerMultiplier?: unknown;
}
const rawOf = (i: Item | null | undefined): RawItemFields | null => (i ? (i as unknown as RawItemFields) : null);
const num = (v: unknown): v is number => typeof v === 'number' && !isNaN(v);
/**
 * Armor value of any defensive item (armor pieces and shields); 0 for anything else. Field-based, not
 * instanceof: an item loaded from a save can be a plain object with only the raw fields.
 */
const armorOf = (i: Item | null | undefined): number => {
  const a = rawOf(i);
  if (!a) return 0;
  if (num(a.armor)) return a.armor;
  return num(a._armor) ? Math.ceil(a._armor * (num(a.powerMultiplier) ? a.powerMultiplier : 1)) : 0;
};
/** Damage range of a weapon (getters or raw fields); 0-0 for anything else. */
const damageOf = (i: Item | null | undefined): { min: number, max: number } => {
  const a = rawOf(i);
  if (!a) return { min: 0, max: 0 };
  const m = num(a.powerMultiplier) ? a.powerMultiplier : 1;
  const min = num(a.minDamage) ? a.minDamage : num(a._minDamage) ? Math.ceil(a._minDamage * m) : 0;
  const max = num(a.maxDamage) ? a.maxDamage : num(a._maxDamage) ? Math.ceil(a._maxDamage * m) : 0;
  return { min, max };
};

@Component({
    selector: 'app-player-info-panel',
    templateUrl: './player-info-panel.component.html',
    styleUrls: ['./player-info-panel.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class PlayerInfoPanelComponent implements OnChanges, OnInit, OnDestroy {
  readonly trackByName = trackByName;
  /** Collapsed state: no prize, no loss message. The host shrinks to one line so Recent drops gets the height. */
  @HostBinding('class.is-empty') get isEmpty(): boolean { return !this.shouldShowComparison && this.playerCurrentHP > 0; }
  // Inputs are setters that mark the view: specs write them directly, and OnPush would not redraw otherwise.
  private _rewardItem: Item | null | undefined = null;
  @Input() get rewardItem(): Item | null | undefined { return this._rewardItem; }
  set rewardItem(v: Item | null | undefined) { this._rewardItem = v; this.cdr.markForCheck(); }
  private _rewardEquivalent: Item | null | undefined = null;
  @Input() get rewardEquivalent(): Item | null | undefined { return this._rewardEquivalent; }
  set rewardEquivalent(v: Item | null | undefined) { this._rewardEquivalent = v; this.cdr.markForCheck(); }
  private _combatActive: boolean = true;
  @Input() get combatActive(): boolean { return this._combatActive; }
  set combatActive(v: boolean) { this._combatActive = v; this.cdr.markForCheck(); }
  private _playerCurrentHP: number = 0;
  @Input() get playerCurrentHP(): number { return this._playerCurrentHP; }
  set playerCurrentHP(v: number) { this._playerCurrentHP = v; this.cdr.markForCheck(); }
  private _showPercents: boolean = false;
  @Input() get showPercents(): boolean { return this._showPercents; }
  set showPercents(v: boolean) { this._showPercents = v; this.cdr.markForCheck(); }
  private _mouseX: number = 0;
  @Input() get mouseX(): number { return this._mouseX; }
  set mouseX(v: number) { this._mouseX = v; this.cdr.markForCheck(); }
  private _mouseY: number = 0;
  @Input() get mouseY(): number { return this._mouseY; }
  set mouseY(v: number) { this._mouseY = v; this.cdr.markForCheck(); }

  @Output() equipClicked = new EventEmitter<void>();
  @Output() discardClicked = new EventEmitter<void>();
  @Output() retryClicked = new EventEmitter<void>();

  private _hoveredItem: Item | null | undefined = null;
  get hoveredItem(): Item | null | undefined { return this._hoveredItem; }
  set hoveredItem(v: Item | null | undefined) { this._hoveredItem = v; this.cdr.markForCheck(); }

  private feedSub?: Subscription;

  constructor(private lootFeed: LootFeedService, private cdr: ChangeDetectorRef) {}

  /** The auto-handled outcome label reads the newest loot-feed entry, so a feed change redraws the panel. */
  ngOnInit(): void {
    this.feedSub = this.lootFeed.entries$.subscribe(() => this.cdr.markForCheck());
  }

  ngOnDestroy(): void {
    this.feedSub?.unsubscribe();
  }

  // The hovered box can leave the DOM under a still pointer (no mouseleave fires), so drop the hover when its inputs move.
  ngOnChanges(changes: SimpleChanges): void {
    // Pointer moved while not over a reward box: a tooltip left by focus must close.
    if ((changes['mouseX'] || changes['mouseY']) && !this.pointerOver) this.hoveredItem = null;
    if (changes['rewardItem'] || changes['rewardEquivalent'] || changes['combatActive']) this.hoveredItem = null;
    // The box leaves the DOM when HP hits 0; an HP tick above 0 must keep the hover.
    if (changes['playerCurrentHP'] && changes['playerCurrentHP'].currentValue <= 0) this.hoveredItem = null;
  }

  /** Focus opens the tooltip only for keyboard focus; a click leaves focus behind and Chromium re-fires focusin on window refocus. */
  onBoxFocus(item: Item | null | undefined, event: Event): void {
    if (this.windowRefocus) return;
    let visible = true;
    try { visible = (event.target as Element).matches(':focus-visible'); } catch { visible = true; }
    if (visible) this.hoveredItem = item;
  }

  private pointerOver = false;
  /** True from a window blur until the next key or pointer press: a focusin in between is the window regaining focus. */
  private windowRefocus = false;

  onBoxEnter(item: Item | null | undefined): void { this.pointerOver = true; this.hoveredItem = item; }
  onBoxLeave(): void { this.pointerOver = false; this.hoveredItem = null; }

  @HostListener('window:blur')
  onWindowBlur(): void { this.hoveredItem = null; this.windowRefocus = true; }

  @HostListener('document:keydown')
  @HostListener('document:pointerdown')
  onUserInput(): void { this.windowRefocus = false; }

  /** Outcome text when the newest feed entry for this prize was already settled automatically (RWD-2), else ''. */
  get autoHandled(): string {
    const r = this.rewardItem;
    const last = this.lootFeed.snapshot[0];
    if (!r || !last || last.outcome === 'pending') return '';
    if (last.item.name !== r.name || last.item.level !== r.level) return '';
    return OUTCOME_LABELS[last.outcome].toLowerCase();
  }

  /** Tooltip sits up and to the left of the cursor so it never covers the Equip / Discard buttons below the items. */
  get tooltipX(): number { return Math.max(8, this.mouseX - 290); }
  get tooltipY(): number { return Math.max(8, this.mouseY - 180); }

  get shouldShowComparison(): boolean {
    // Only show comparison if:
    // 1. There's a reward item
    // 2. Combat is not active
    // 3. Player won (HP > 0)
    // 4. Items are different (not comparing item to itself)
    if (!this.rewardItem || this.combatActive || this.playerCurrentHP <= 0) {
      return false;
    }

    // If there's no equivalent item, show (new slot)
    if (!this.rewardEquivalent) {
      return true;
    }

    // Check if they're the same item (by name and level to catch the flash bug)
    const sameItem = this.rewardItem.name === this.rewardEquivalent.name &&
                     this.rewardItem.level === this.rewardEquivalent.level;

    return !sameItem;
  }

  equip(): void {
    this.settleRow('equipped');
    this.equipClicked.emit();
  }

  discardForSkill(): void {
    this.settleRow('discarded');
    this.discardClicked.emit();
  }

  private settleRow(outcome: 'equipped' | 'discarded'): void {
    const r = this.rewardItem;
    if (r) this.lootFeed.settlePending(r.name, r.level, outcome);
  }

  retry(): void {
    this.retryClicked.emit();
  }

  getArmorDiff(): number | null {
    if (!this.rewardItem || !this.rewardEquivalent) return null;
    const newArmor = armorOf(this.rewardItem);
    const currentArmor = armorOf(this.rewardEquivalent);
    if (newArmor === 0 && currentArmor === 0) return null;
    return newArmor - currentArmor;
  }

  getNewArmor(): number {
    return armorOf(this.rewardItem);
  }

  getCurrentArmor(): number {
    return armorOf(this.rewardEquivalent);
  }

  getDamageDiff(): number | null {
    if (!this.rewardItem || !this.rewardEquivalent) return null;
    const { min: newMin, max: newMax } = damageOf(this.rewardItem);
    const { min: currentMin, max: currentMax } = damageOf(this.rewardEquivalent);
    if (newMin === 0 && newMax === 0 && currentMin === 0 && currentMax === 0) return null;
    const newAvg = (newMin + newMax) / 2;
    const currentAvg = (currentMin + currentMax) / 2;
    return Math.round(newAvg - currentAvg);
  }

  getNewDamage(): string {
    if (!this.rewardItem) return '0';
    const { min, max } = damageOf(this.rewardItem);
    return `${min}-${max}`;
  }

  getCurrentDamage(): string {
    if (!this.rewardEquivalent) return '0';
    const { min, max } = damageOf(this.rewardEquivalent);
    return `${min}-${max}`;
  }

  private comparisonCache: { name: string, current: number, new: number, diff: number }[] = [];

  getStatComparisons(): { name: string, current: number, new: number, diff: number }[] {
    this.comparisonCache = stableList(this.comparisonCache, this.computeStatComparisons());
    return this.comparisonCache;
  }

  private computeStatComparisons(): { name: string, current: number, new: number, diff: number }[] {
    if (!this.rewardItem || !this.rewardEquivalent) return [];
    const stats = ['Strength', 'Stamina', 'Agility', 'Intellect', 'Spirit'];
    const comparisons: { name: string, current: number, new: number, diff: number }[] = [];
    for (const stat of stats) {
      const newValue = this.getStatValue(this.rewardItem, stat);
      const currentValue = this.getStatValue(this.rewardEquivalent, stat);
      if (newValue !== 0 || currentValue !== 0) {
        comparisons.push({
          name: stat,
          current: currentValue,
          new: newValue,
          diff: newValue - currentValue
        });
      }
    }
    return comparisons;
  }

  private getStatValue(item: Item, statName: string): number {
    const stat = item.stats?.find(s => s.stat === statName);
    return stat?.amount || 0;
  }

  formatDiff(diff: number): string {
    if (diff > 0) return `+${diff}`;
    return `${diff}`;
  }

  getChangeClass(diff: number): string {
    if (diff > 0) return 'positive';
    if (diff < 0) return 'negative';
    return 'neutral';
  }
}

