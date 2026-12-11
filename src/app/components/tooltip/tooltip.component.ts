import { trackByIndex, trackByValue } from '../track-by';
import {AfterViewChecked, Component, ElementRef, Input, ViewChild, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck} from '@angular/core';
import {Item} from "../../models/item.model";
import {rarityColor, rarityLabel} from "../../pipes/rarity";
import {assetUrl} from "../../data/art";
import {ITEM_SETS} from "../../models/item-set.model";
import {PlayerManagementService} from "../../services/player-management.service";

const TIP_GAP = 10;
const TIP_MARGIN = 8;
const COMPARE_STATS = ['Strength', 'Stamina', 'Agility', 'Intellect', 'Spirit'];

/**
 * Places a tooltip box next to the pointer and keeps it inside the viewport:
 * flips to the left / above the pointer when it would overflow, then clamps to the margin.
 */
export function computeTooltipPosition(mouseX: number, mouseY: number, width: number, height: number,
                                       viewW: number, viewH: number): {left: number, top: number} {
  let left = mouseX + TIP_GAP;
  if (left + width + TIP_MARGIN > viewW) left = mouseX - TIP_GAP - width;
  let top = mouseY + TIP_GAP;
  if (top + height + TIP_MARGIN > viewH) top = mouseY - TIP_GAP - height;
  left = Math.max(TIP_MARGIN, Math.min(left, viewW - width - TIP_MARGIN));
  top = Math.max(TIP_MARGIN, Math.min(top, viewH - height - TIP_MARGIN));
  return {left, top};
}

@Component({
    selector: 'app-tooltip',
    templateUrl: './tooltip.component.html',
    styleUrls: ['./tooltip.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class TooltipComponent implements AfterViewChecked, DoCheck {
  readonly trackByIndex = trackByIndex;
  readonly trackByValue = trackByValue;

  @ViewChild('box') box?: ElementRef<HTMLElement>;
  /** Compare against the equipped piece (off for tooltips that already show the equipped item). */
  private _compare = true;
  @Input() set compare(v: boolean) { this._compare = v; this.cdr.markForCheck(); }
  get compare(): boolean { return this._compare; }

  /** Stat deltas of the hovered item versus the item worn in the same slot (empty when it is the worn item). */
  /** The item worn in the hovered item's slot, when a comparison applies (undefined for the worn item itself). */
  get wornItem(): Item | undefined {
    if (!this.compare || !this.item) return undefined;
    const worn = this.playerService?.playerSet?.slots.get(this.item.slot);
    return worn && worn !== this.item ? worn : undefined;
  }

  /** True when nothing is worn in this slot, so the hovered item is a pure gain. */
  get slotEmpty(): boolean {
    if (!this.compare || !this.item) return false;
    return !this.playerService?.playerSet?.slots.get(this.item.slot);
  }

  get comparison(): {stat: string, delta: number}[] {
    const worn = this.wornItem;
    if (!worn) return [];
    return COMPARE_STATS
      .map(stat => ({stat, delta: Math.round(this.item.getStatValue(stat) - worn.getStatValue(stat))}))
      .filter(d => d.delta !== 0);
  }

  ngAfterViewChecked() {
    const el = this.box?.nativeElement;
    if (!el || this.mouseX === undefined || this.mouseY === undefined) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    el.style.maxHeight = (vh - 16) + 'px';
    const pos = computeTooltipPosition(this.mouseX, this.mouseY, el.offsetWidth, el.offsetHeight, vw, vh);
    el.style.left = pos.left + 'px';
    el.style.top = pos.top + 'px';
  }


  // OnPush: these are written by the parent binding and also directly by specs/other code, so each is a setter
  // that marks the view (same pattern as tutorial-overlay).
  private _item!: Item;
  private _showPercents = false;
  private _equippedSetPieces?: number;
  private _mouseX?: number;
  private _mouseY?: number;
  @Input() set item(v: Item) { this._item = v; this.cdr.markForCheck(); }
  get item(): Item { return this._item; }
  @Input() set showPercents(v: boolean) { this._showPercents = v; this.cdr.markForCheck(); }
  get showPercents(): boolean { return this._showPercents; }
  @Input() set equippedSetPieces(v: number | undefined) { this._equippedSetPieces = v; this.cdr.markForCheck(); } // How many pieces of this set are equipped
  get equippedSetPieces(): number | undefined { return this._equippedSetPieces; }
  @Input() set mouseX(v: number | undefined) { this._mouseX = v; this.cdr.markForCheck(); }
  get mouseX(): number | undefined { return this._mouseX; }
  @Input() set mouseY(v: number | undefined) { this._mouseY = v; this.cdr.markForCheck(); }
  get mouseY(): number | undefined { return this._mouseY; }

  private lastWorn: unknown;
  private lastSetCount = -1;
  /** The comparison and set count read live equipment, so mark when the worn item or the count changes. */
  ngDoCheck(): void {
    const worn = this.item ? this.playerService?.playerSet?.slots.get(this.item.slot) : undefined;
    const count = this.item ? this.setEquippedCount : 0;
    if (worn !== this.lastWorn || count !== this.lastSetCount) {
      this.lastWorn = worn;
      this.lastSetCount = count;
      this.cdr.markForCheck();
    }
  }

  /** Set when the icon fails to load, so the broken image is hidden. */
  iconFailed = false;

  get iconUrl(): string {
    return this.item?.imagePath ? assetUrl(this.item.imagePath) : '';
  }

  get itemLevel(): number {
    return this.item ? Math.round(this.item.level): 0;
  }

  get rarityLabel(): string {
    return rarityLabel(this.item);
  }

  get rarityColor(): string {
    return rarityColor(this.item);
  }

  get avgPercent(): number {
    return this.item.averagePercent;
  }

  get isSetItem(): boolean {
    return !!this.item.setId;
  }

  get setInfo() {
    if (!this.item.setId) return null;
    const set = ITEM_SETS.find(s => s.id === this.item.setId);
    return set;
  }

  /** Pieces of this item's set the player is wearing (callers may pass it; otherwise counted here). */
  get setEquippedCount(): number {
    if (this.equippedSetPieces !== undefined) return this.equippedSetPieces;
    const setId = this.item?.setId;
    if (!setId) return 0;
    let count = 0;
    this.playerService?.playerSet?.slots.forEach(equipped => { if (equipped?.setId === setId) count++; });
    return count;
  }

  constructor(private playerService: PlayerManagementService, private cdr: ChangeDetectorRef) { }

}
