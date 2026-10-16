import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { InventorySlotComponent } from './inventory-slot.component';
import { Weapon } from '../../models/item.model';

describe('InventorySlotComponent', () => {
  let component: InventorySlotComponent;
  let fixture: ComponentFixture<InventorySlotComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ InventorySlotComponent ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InventorySlotComponent);
    component = fixture.componentInstance;

    // Provide a mock item to avoid template errors
    component.item = new Weapon('Test', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 5, [], [], 'Common');

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('labels empty slots with the slot name', () => {
    component.item = undefined;
    component.slotName = 'Head';
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Head');
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.empty-frame')?.getAttribute('aria-label')).toBe('Empty Head slot');
    expect(el.querySelector('[tabindex]')).toBeTruthy();
  });
});
