import {Component, Input, OnInit} from '@angular/core';
import {Item} from "../../models/item.model";
import {rarityColor, rarityLabel} from "../../pipes/rarity";
import {assetUrl} from "../../data/art";
import {ITEM_SETS} from "../../models/item-set.model";

@Component({
  selector: 'app-tooltip',
  templateUrl: './tooltip.component.html',
  styleUrls: ['./tooltip.component.css']
})
export class TooltipComponent implements OnInit {

  @Input() item!: Item;
  @Input() showPercents = false;
  @Input() equippedSetPieces?: number; // How many pieces of this set are equipped
  @Input() mouseX?: number;
  @Input() mouseY?: number;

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

  get setEquippedCount(): number {
    return this.equippedSetPieces || 0;
  }

  constructor() { }

  ngOnInit() {
  }
}
