import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { InventoryComponent } from './inventory.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { ItemFilterService } from '../../services/item-filter.service';
import { BehaviorSubject } from 'rxjs';
import { Item } from '../../models/item.model';
import { createItemFilterServiceMock, createPlayerManagementServiceMock } from '../../testing/mock-services';

@Component({
  template: `<app-inventory></app-inventory>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class HostComponent {}

describe('InventoryComponent', () => {
  let component: InventoryComponent;
  let fixture: ComponentFixture<InventoryComponent>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;
  let mockItemFilterService: jasmine.SpyObj<ItemFilterService>;

  beforeEach(async () => {
    mockPlayerService = createPlayerManagementServiceMock(
      ['undoEquip'],
      {
        currentItems: new Map(),
        lastReplacedItem: null,
        playerSet: {
          slots: new Map(),
          updateObservable: new BehaviorSubject<boolean>(false)
        }
      }
    );

    mockItemFilterService = createItemFilterServiceMock(
      ['setFiltering', 'setAutoEquip'],
      {
        isFiltering: false,
        isAutoEquiping: false
      }
    );

    await TestBed.configureTestingModule({
      imports: [FormsModule],
      declarations: [ InventoryComponent, HostComponent ],
      providers: [
        { provide: PlayerManagementService, useValue: mockPlayerService },
        { provide: ItemFilterService, useValue: mockItemFilterService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InventoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders one slot per left and right slot name', () => {
    const slots = (fixture.nativeElement as HTMLElement).querySelectorAll('app-inventory-slot');
    expect(slots.length).toBe(component.leftSlots.length + component.rightSlots.length);
    expect(slots.length).toBe(14);
  });

  it('announces an equip with a toast and slot flash', () => {
    mockPlayerService.playerSet.slots.set('Head', { name: 'Iron Helm' } as Item);
    mockPlayerService.playerSet.updateObservable.next(true);
    expect(component.toast).toBe('Equipped Iron Helm (Head)');
    expect(component.flashSlot).toBe('Head');
  });

  it('reads equipped items from the player set by slot name', () => {
    const helm = { name: 'Test Helm' } as Item;
    mockPlayerService.playerSet.slots.set('Head', helm);
    expect(component.helmet).toBe(helm);
    expect(component.chest).toBeUndefined();
  });

  it('sets the hover item and shows the tooltip only when an item is given', () => {
    const helm = { name: 'Test Helm' } as Item;
    component.setHoverItem(undefined);
    expect(mockPlayerService.showTooltip).toBeFalsy();
    component.setHoverItem(helm);
    expect(mockPlayerService._hoverItem).toBe(helm);
    expect(mockPlayerService.showTooltip).toBeTrue();
    component.removeHoverItem();
    expect(mockPlayerService.showTooltip).toBeFalse();
  });

  it('marks for check when the inventory observable emits', () => {
    const cdr = (component as unknown as { _changeDetectorRef: { markForCheck: () => void } })._changeDetectorRef;
    spyOn(cdr, 'markForCheck');
    mockPlayerService.playerSet.updateObservable.next(true);
    expect(cdr.markForCheck).toHaveBeenCalled();
  });

  it('refreshes the tooltip when the hovered slot item changes under the pointer', () => {
    const a = { name: 'Old' } as Item;
    const b = { name: 'New' } as Item;
    mockPlayerService.playerSet.slots.set('Head', a);
    component.setHoverItem(a, 'Head');
    mockPlayerService.playerSet.slots.set('Head', b);
    mockPlayerService.playerSet.updateObservable.next(true);
    expect(mockPlayerService._hoverItem).toBe(b);
    expect(mockPlayerService.showTooltip).toBeTrue();
  });

  it('shows the tooltip when an empty hovered slot receives an item, and hides it when emptied', () => {
    const b = { name: 'New' } as Item;
    component.setHoverItem(undefined, 'Neck');
    mockPlayerService.playerSet.slots.set('Neck', b);
    mockPlayerService.playerSet.updateObservable.next(true);
    expect(mockPlayerService._hoverItem).toBe(b);
    expect(mockPlayerService.showTooltip).toBeTrue();
    mockPlayerService.playerSet.slots.delete('Neck');
    mockPlayerService.playerSet.updateObservable.next(true);
    expect(mockPlayerService.showTooltip).toBeFalse();
  });

  it('does not touch the tooltip after the pointer left the slot', () => {
    const a = { name: 'Old' } as Item;
    component.setHoverItem(a, 'Head');
    component.removeHoverItem();
    mockPlayerService.playerSet.slots.set('Head', { name: 'New' } as Item);
    mockPlayerService.playerSet.updateObservable.next(true);
    expect(mockPlayerService.showTooltip).toBeFalse();
  });

  it('opens the tooltip on keyboard focus only, not on refocus after a click', () => {
    const helm = { name: 'Test Helm' } as Item;
    const evt = (v: boolean) => ({ target: { matches: () => v } }) as unknown as Event;
    component.onSlotFocus(helm, 'Head', evt(false));
    expect(mockPlayerService.showTooltip).toBeFalsy();
    component.onSlotFocus(helm, 'Head', evt(true));
    expect(mockPlayerService.showTooltip).toBeTrue();
  });

  it('ignores a focusin from the window regaining focus, but opens after a key press', () => {
    const helm = { name: 'Helm' } as Item;
    const evt = { target: { matches: () => true } } as unknown as Event;
    component.onWindowBlur();
    component.onSlotFocus(helm, 'Head', evt);
    expect(mockPlayerService.showTooltip).toBeFalsy();
    component.onUserInput();
    component.onSlotFocus(helm, 'Head', evt);
    expect(mockPlayerService.showTooltip).toBeTrue();
  });

  it('re-renders under OnPush when an equip arrives through the service', () => {
    // Host-wrapped: the OnPush component is a child, so it redraws only if it was marked for check.
    const host = TestBed.createComponent(HostComponent);
    host.detectChanges();
    const toastEl = () => (host.nativeElement as HTMLElement).querySelector('.equip-toast')!.textContent;
    expect(toastEl()).toBe('');
    mockPlayerService.playerSet.slots.set('Head', { name: 'Iron Helm' } as Item);
    mockPlayerService.playerSet.updateObservable.next(true);
    host.detectChanges();
    expect(toastEl()).toContain('Equipped Iron Helm (Head)');
  });

  it('clears the global tooltip on destroy', () => {
    component.setHoverItem({ name: 'Helm' } as Item, 'Head');
    expect(mockPlayerService.showTooltip).toBeTrue();
    component.ngOnDestroy();
    expect(mockPlayerService.showTooltip).toBeFalse();
  });
});
