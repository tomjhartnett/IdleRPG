import { Item } from '../models/item.model';

/** Rarity label and CSS colour variable for an item. Set items get their own token so they differ from Mythic. */
export function rarityLabel(item: Pick<Item, 'rarity' | 'setId'> | null | undefined): string {
  if (!item) return '';
  return item.setId ? `Set (${item.rarity})` : item.rarity;
}

export function rarityColor(item: Pick<Item, 'rarity' | 'setId'> | null | undefined): string {
  if (!item) return 'var(--text-secondary)';
  if (item.setId) return 'var(--rarity-set)';
  return `var(--rarity-${item.rarity.toLowerCase()})`;
}
