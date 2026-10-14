import {Component, Input, OnInit} from '@angular/core';
import {Item} from "../../models/item.model";
import {assetUrl} from "../../data/art";

@Component({
  selector: 'app-inventory-slot',
  templateUrl: './inventory-slot.component.html',
  styleUrls: ['./inventory-slot.component.css']
})
export class InventorySlotComponent implements OnInit {

  @Input() item: Item | undefined;
  /** Name of the equipment slot (e.g. Head); shown as a ghost label when empty. */
  @Input() slotName = '';

  get imageSource() {
    return assetUrl(this.item ? this.item.imagePath : 'empty.jpg');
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

  constructor() { }

  ngOnInit(): void {
  }
}
