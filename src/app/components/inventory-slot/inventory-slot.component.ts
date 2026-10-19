import {ChangeDetectionStrategy, ChangeDetectorRef, Component, DoCheck, Input, OnInit} from '@angular/core';
import {Item} from "../../models/item.model";
import {assetUrl} from "../../data/art";

@Component({
  selector: 'app-inventory-slot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inventory-slot.component.html',
  styleUrls: ['./inventory-slot.component.css']
})
export class InventorySlotComponent implements OnInit, DoCheck {

  @Input() item: Item | undefined;
  /** Name of the equipment slot (e.g. Head); shown as a ghost label when empty. */
  @Input() slotName = '';

  // Roving tabindex: the grid parent sets 0 on one slot and -1 on the rest.
  @Input() tabIndex = 0;

  // Shape glyph per rarity so rarity is not colour-only (Q-27 d).
  get rarityGlyph(): string {
    if (!this.item) return '';
    if (this.item.setId) return '\u2726';
    switch (this.item.rarity) {
      case 'Common': return '\u25CB';
      case 'Uncommon': return '\u25CF';
      case 'Rare': return '\u25C6';
      case 'Epic': return '\u25B2';
      case 'Legendary': return '\u2605';
      default: return '\u2756';
    }
  }

  get imageSource() {
    return this.item ? assetUrl(this.item.imagePath) : '';
  }

  get borderColor() {
    if (this.item?.ancient) return '#facc15';
    return this.item ? this.item.color : '#fff';
  }

  get altText(): string {
    if (this.item) return this.item.name;
    return this.slotName ? 'Empty ' + this.slotName + ' slot' : 'Empty slot';
  }

  get ariaLabel(): string {
    if (!this.item) return this.altText;
    return this.item.name + ', ' + (this.item.setId ? 'Set' : this.item.rarity);
  }

  constructor(private cdr: ChangeDetectorRef) { }

  // Everything the template reads from the item. Items change in place (reinforce, reforge rank, ancient), which an
  // OnPush view cannot see, so compare this signature on every check and mark the view dirty when it moves.
  private lastSig = '';
  private lastItem: Item | undefined;
  ngDoCheck(): void {
    const i = this.item;
    const sig = i ? [i.name, i.imagePath, i.color, i.rarity, i.setId, i.ancient, i.reforgeRank, i.reinforceLevel].join('|') : '';
    if (sig !== this.lastSig || i !== this.lastItem) {
      this.lastSig = sig;
      this.lastItem = i;
      this.cdr.markForCheck();
    }
  }

  ngOnInit(): void {
  }
}
