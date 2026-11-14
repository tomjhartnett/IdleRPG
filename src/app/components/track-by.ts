// Shared trackBy functions for *ngFor (CODEUI-5). Bind as a field: `readonly trackByIndex = trackByIndex;`.

/** Track by position: for lists of plain values or lists that only ever change in place. */
export function trackByIndex(index: number, _item?: unknown): number {
  return index;
}

/** Track by the item's `id`. */
export function trackById(_: number, item: { id: string | number }): string | number {
  return item.id;
}

/** Track by the value itself: for lists of unique strings. */
export function trackByValue<T>(_: number, value: T): T {
  return value;
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Template methods that build a fresh array each change detection (CODEUI-4) return the previous array when the new
// one holds the same data, so *ngFor sees an unchanged reference and does not rebuild the DOM. The compute stays
// correct on every call (no stale cache); only the result identity is stable. Use only on small plain-data lists.
export function stableList<T>(prev: readonly T[] | undefined, next: T[], eq: (a: T, b: T) => boolean = sameJson): T[] {
  if (prev && prev.length === next.length && next.every((n, i) => eq(prev[i], n))) return prev as T[];
  return next;
}

// Track by the item's name.
export function trackByName(_: number, item: { name: string }): string {
  return item.name;
}

// Track by key (keyvalue pipe entries).
export function trackByKey(_: number, entry: { key: unknown }): unknown {
  return entry.key;
}
