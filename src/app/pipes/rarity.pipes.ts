import { Pipe, PipeTransform } from '@angular/core';
import { Item } from '../models/item.model';
import { rarityColor, rarityLabel } from './rarity';

@Pipe({
    name: 'rarityLabel',
    standalone: false
})
export class RarityLabelPipe implements PipeTransform {
  transform(item: Item | null | undefined): string { return rarityLabel(item); }
}

@Pipe({
    name: 'rarityColor',
    standalone: false
})
export class RarityColorPipe implements PipeTransform {
  transform(item: Item | null | undefined): string { return rarityColor(item); }
}
