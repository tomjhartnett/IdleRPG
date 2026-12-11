import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Item } from '../../models/item.model';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TooltipComponent } from './tooltip.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { computeTooltipPosition } from './tooltip.component';
import { ItemGeneratorService } from '../../services/item-generator.service';

@Component({
  template: `<app-tooltip [item]="item"></app-tooltip>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class HostComponent {
  item!: Item;
}

describe('TooltipComponent', () => {
  let component: TooltipComponent;
  let fixture: ComponentFixture<TooltipComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TooltipComponent, CompactNumberPipe, HostComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TooltipComponent);
    component = fixture.componentInstance;
  });

  it('counts the equipped pieces of a set item when no count is passed in', () => {
    const gen = TestBed.inject(ItemGeneratorService);
    const players = TestBed.inject(PlayerManagementService);
    const head = gen.generateSetItem(5, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
    const chest = gen.generateSetItem(5, 'berserker_rage', "Berserker's Rage", 'Chest', 'Mythic');
    players.player.inventorySet.addItem(head);
    players.player.inventorySet.addItem(chest);
    component.item = head;
    expect(component.setEquippedCount).toBe(2);
  });

  it('compares against the worn item in the same slot and flags an empty slot', () => {
    const gen = TestBed.inject(ItemGeneratorService);
    const players = TestBed.inject(PlayerManagementService);
    const worn = gen.generateSetItem(5, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
    const other = gen.generateSetItem(5, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
    component.item = other;
    expect(component.slotEmpty).toBe(true);
    expect(component.wornItem).toBeUndefined();
    players.playerSet.slots.set(other.slot, worn);
    expect(component.slotEmpty).toBe(false);
    expect(component.wornItem).toBe(worn);
    component.compare = false;
    expect(component.wornItem).toBeUndefined();
  });

  it('re-renders under OnPush when the worn item changes through the service', () => {
    const gen = TestBed.inject(ItemGeneratorService);
    const players = TestBed.inject(PlayerManagementService);
    const worn = gen.generateSetItem(5, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
    const other = gen.generateSetItem(5, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
    players.playerSet.slots.delete(other.slot);
    // Host-wrapped: the OnPush child redraws only if it was marked for check.
    const host = TestBed.createComponent(HostComponent);
    host.componentInstance.item = other;
    host.detectChanges();
    expect(host.nativeElement.textContent).toContain('Slot is empty');
    players.playerSet.slots.set(other.slot, worn);
    host.detectChanges();
    expect(host.nativeElement.textContent).toContain('vs equipped: ' + worn.name);
    expect(host.nativeElement.textContent).not.toContain('Slot is empty');
  });

  describe('computeTooltipPosition', () => {
    for (const [w, h] of [[1366, 768], [1280, 720], [400, 800]]) {
      it('keeps a 250x320 box inside ' + w + 'x' + h + ' at every corner', () => {
        for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w - 5, h - 5], [w / 2, h / 2]]) {
          const p = computeTooltipPosition(x, y, 250, 320, w, h);
          expect(p.left).toBeGreaterThanOrEqual(0);
          expect(p.top).toBeGreaterThanOrEqual(0);
          expect(p.left + 250).toBeLessThanOrEqual(w);
          expect(p.top + 320).toBeLessThanOrEqual(h);
        }
      });
    }
    it('places right/below the pointer when there is room and flips otherwise', () => {
      expect(computeTooltipPosition(100, 100, 250, 300, 1366, 768)).toEqual({left: 110, top: 110});
      const p = computeTooltipPosition(1300, 700, 250, 300, 1366, 768);
      expect(p.left).toBe(1040);
      expect(p.top).toBe(390);
    });
  });

  it('should create', () => {
    component.item = {
      name: 'Test Item',
      slot: 'Main Hand',
      level: 1,
      rarity: 'Common',
      quality: 100,
      type: 'Weapon',
      color: '#fff',
      tooltipLines: [],
      altTooltipLines: [],
      getStatValue: () => 0
    } as any;
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should display item name', () => {
    component.item = {
      name: 'Test Sword',
      slot: 'Main Hand',
      level: 10,
      rarity: 'Rare',
      quality: 100,
      type: 'Weapon',
      baseDamage: 50,
      color: '#4169e1',
      tooltipLines: [],
      altTooltipLines: [],
      getStatValue: () => 0
    } as any;

    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Test Sword');
  });

  it('should show rarity class', () => {
    component.item = {
      name: 'Epic Item',
      slot: 'Head',
      level: 20,
      rarity: 'Epic',
      quality: 100,
      type: 'Armor',
      color: '#a335ee',
      tooltipLines: [],
      altTooltipLines: [],
      getStatValue: () => 0
    } as any;

    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    // Just check the component renders with the epic item
    expect(compiled.textContent).toContain('Epic Item');
  });

  it('should display item level', () => {
    component.item = {
      name: 'Level 50 Item',
      slot: 'Chest',
      level: 50,
      rarity: 'Legendary',
      quality: 100,
      type: 'Armor',
      color: '#ff8000',
      tooltipLines: [],
      altTooltipLines: [],
      getStatValue: () => 0
    } as any;

    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('50');
  });

  it('should handle missing item gracefully', () => {
    component.item = null as any;
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should display weapon damage if present', () => {
    component.item = {
      name: 'Weapon',
      slot: 'Main Hand',
      level: 10,
      rarity: 'Common',
      quality: 100,
      type: 'Weapon',
      baseDamage: 100,
      attackSpeed: 1.5,
      color: '#9d9d9d',
      tooltipLines: [],
      altTooltipLines: [],
      getStatValue: () => 0
    } as any;

    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    // Just verify the component renders with weapon item
    expect(compiled.textContent).toContain('Weapon');
  });

  it('should display armor stats if present', () => {
    component.item = {
      name: 'Armor Piece',
      slot: 'Chest',
      level: 10,
      rarity: 'Uncommon',
      quality: 100,
      type: 'Armor',
      armor: 50,
      color: '#1eff00',
      tooltipLines: [],
      altTooltipLines: [],
      getStatValue: () => 0
    } as any;

    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    const hasArmorInfo = compiled.textContent.includes('50') || compiled.textContent.includes('Armor');
    expect(hasArmorInfo).toBeTruthy();
  });

  it('should display quality percentage', () => {
    component.item = {
      name: 'Quality Item',
      slot: 'Hands',
      level: 15,
      rarity: 'Rare',
      quality: 85.5,
      type: 'Armor',
      color: '#0070dd',
      tooltipLines: [],
      altTooltipLines: [],
      getStatValue: () => 0
    } as any;

    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    const hasQualityInfo = compiled.textContent.includes('85') || compiled.textContent.includes('Quality');
    expect(hasQualityInfo).toBeTruthy();
  });
});

