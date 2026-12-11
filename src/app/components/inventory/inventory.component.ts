import { trackByValue } from '../track-by';
import {ChangeDetectorRef, Component, HostListener, OnDestroy, ChangeDetectionStrategy, DoCheck} from '@angular/core';
import {PlayerManagementService} from "../../services/player-management.service";
import {BehaviorSubject, Subscription} from "rxjs";
import {Item} from "../../models/item.model";

@Component({
    selector: 'app-inventory',
    templateUrl: './inventory.component.html',
    styleUrls: ['./inventory.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class InventoryComponent implements OnDestroy, DoCheck {
  readonly trackByValue = trackByValue;

  inventoryObservable: BehaviorSubject<boolean>;
  private subscription: Subscription;

  readonly leftSlots = ['Head', 'Neck', 'Shoulders', 'Back', 'Chest', 'Wrists', 'Main Hand'];
  readonly rightSlots = ['Hands', 'Waist', 'Legs', 'Feet', 'Finger', 'Trinket', 'Off Hand'];

  // Roving tabindex: one tab stop for the grid, arrow keys move between slots (Q-27 g).
  activeSlot = 'Head';

  onKey(ev: KeyboardEvent): void {
    const all = [...this.leftSlots, ...this.rightSlots];
    const i = all.indexOf(this.activeSlot);
    let n = i;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') n = Math.min(all.length - 1, i + 1);
    else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') n = Math.max(0, i - 1);
    else if (ev.key === 'Home') n = 0;
    else if (ev.key === 'End') n = all.length - 1;
    else return;
    ev.preventDefault();
    this.activeSlot = all[n];
    const root = (ev.currentTarget as HTMLElement).closest('.main');
    setTimeout(() => root?.querySelectorAll<HTMLElement>('.slot')[n]?.focus());
  }

  // OnPush: equips arrive through updateObservable (marks in the subscriber). If the whole slots map is replaced
  // (e.g. a save load) without a notification, the identity check below marks the view.
  private lastSlotsRef: unknown;
  ngDoCheck(): void {
    const s = this.slots;
    if (s !== this.lastSlotsRef) {
      this.lastSlotsRef = s;
      this._changeDetectorRef.markForCheck();
    }
  }

  get slots() {
    return this.playerManagementService.playerSet.slots;
  }

  get helmet(): Item | undefined {
    return this.slots.get('Head');
  }
  get necklace(): Item | undefined {
    return this.slots.get('Neck');
  }
  get shoulders(): Item | undefined {
    return this.slots.get('Shoulders');
  }
  get cape(): Item | undefined {
    return this.slots.get('Back');
  }
  get chest(): Item | undefined {
    return this.slots.get('Chest');
  }
  get wrists(): Item | undefined {
    return this.slots.get('Wrists');
  }
  get mainhand(): Item | undefined {
    return this.slots.get('Main Hand');
  }


  get hands(): Item | undefined {
    return this.slots.get('Hands');
  }
  get belt(): Item | undefined {
    return this.slots.get('Waist');
  }
  get legs(): Item | undefined {
    return this.slots.get('Legs');
  }
  get feet(): Item | undefined {
    return this.slots.get('Feet');
  }
  get ring(): Item | undefined {
    return this.slots.get('Finger');
  }
  get trinket(): Item | undefined {
    return this.slots.get('Trinket');
  }
  get offhand(): Item | undefined {
    return this.slots.get('Off Hand');
  }

  constructor(
    private playerManagementService: PlayerManagementService,
    private _changeDetectorRef: ChangeDetectorRef
  ) {
    this.inventoryObservable = this.playerManagementService.playerSet.updateObservable;
    this.snapshotSlots();
    // Store the subscription, not the observable
    this.subscription = this.inventoryObservable.subscribe(() => {
      this.detectEquip();
      this.refreshHover();
      this._changeDetectorRef.markForCheck();
    });
  }


  // Slot that just changed (brief flash) and the short "Equipped ..." note; both are cosmetic.
  flashSlot: string | null = null;
  toast = '';
  private lastItems = new Map<string, Item | undefined>();
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  private snapshotSlots(): void {
    this.lastItems = new Map();
    for (const n of [...this.leftSlots, ...this.rightSlots]) this.lastItems.set(n, this.slots.get(n));
  }

  // Compare slots with the last snapshot; a slot that now holds a different item was just equipped.
  private detectEquip(): void {
    let changed: string | null = null;
    for (const n of [...this.leftSlots, ...this.rightSlots]) {
      const now = this.slots.get(n);
      if (now && now !== this.lastItems.get(n)) changed = n;
    }
    if (changed) this.announceEquip(changed, this.slots.get(changed)!);
    this.snapshotSlots();
  }

  announceEquip(slot: string, item: Item): void {
    this.flashSlot = slot;
    this.toast = 'Equipped ' + item.name + ' (' + slot + ')';
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toast = '';
      this.flashSlot = null;
      this._changeDetectorRef.markForCheck();
    }, 2200);
  }

  ngOnDestroy() {
    // Unsubscribe from the subscription, NOT the BehaviorSubject
    this.subscription.unsubscribe();
    clearTimeout(this.toastTimer);
    this.removeHoverItem();
  }

  /** True from a window blur until the next key or pointer press: a focusin in between is the window regaining focus, not navigation. */
  private windowRefocus = false;

  @HostListener('window:blur')
  onWindowBlur(): void { this.windowRefocus = true; }

  @HostListener('document:keydown')
  @HostListener('document:pointerdown')
  onUserInput(): void { this.windowRefocus = false; }

  /** Slot under the pointer or focus; the tooltip follows this slot when its item changes. */
  private hoverSlot: string | null = null;

  setHoverItem(item: Item | undefined, slotName?: string) {
    if (slotName !== undefined) this.hoverSlot = slotName;
    if (item) {
      this.playerManagementService._hoverItem = item;
      this.playerManagementService.showTooltip = true;
    }
  }

  /** Focus shows the tooltip only for keyboard focus; refocusing the window after a click must not open it. */
  onSlotFocus(item: Item | undefined, slotName: string, event: Event) {
    if (this.windowRefocus) return;
    let visible = true;
    try { visible = (event.target as Element).matches(':focus-visible'); } catch { visible = true; }
    if (visible) this.setHoverItem(item, slotName);
  }

  removeHoverItem() {
    this.hoverSlot = null;
    this.playerManagementService.showTooltip = false;
  }

  private refreshHover(): void {
    if (this.hoverSlot === null) return;
    const item = this.slots.get(this.hoverSlot);
    if (item) {
      this.playerManagementService._hoverItem = item;
      this.playerManagementService.showTooltip = true;
    } else {
      this.playerManagementService.showTooltip = false;
    }
  }
}
