import { ComponentFixture, TestBed, fakeAsync, discardPeriodicTasks } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, ViewChild } from '@angular/core';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { SmithingComponent } from './smithing.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { ItemGeneratorService } from '../../services/item-generator.service';
import { RelicManagerService } from '../../services/relic-manager.service';
import { createAudioServiceMock, createPlayerManagementServiceMock } from '../../testing/mock-services';
import { of } from 'rxjs';

@Component({
  template: `<app-smithing></app-smithing>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class SmithingHostComponent {
  @ViewChild(SmithingComponent) child!: SmithingComponent;
}

describe('SmithingComponent', () => {
  let component: SmithingComponent;
  let fixture: ComponentFixture<SmithingComponent>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;

  beforeEach(async () => {
    mockPlayerService = createPlayerManagementServiceMock(
      ['upgradeWeapon'],
      {
        gold: 100,
        playerSet: { slots: new Map() },
        canUpgradeWeapon: false
      }
    );

    await TestBed.configureTestingModule({
      declarations: [ SmithingComponent, CompactNumberPipe, SmithingHostComponent ],
      providers: [
        { provide: PlayerManagementService, useValue: mockPlayerService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SmithingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the smithing advice line naming +25 and +15', () => {
    const t = (fixture.nativeElement.querySelector('.smithing-advice')?.textContent ?? '') as string;
    expect(t).toContain('+25');
    expect(t).toContain('+15');
  });

  it('should get gold from player service', () => {
    expect(component.gold).toBe(100);
  });

  it('should generate slot rows', () => {
    const rows = component.slotRows;
    expect(rows.length).toBe(2);
    expect(rows[0].length).toBe(7);
    expect(rows[1].length).toBe(7);
  });

  it('labels empty slots and items for assistive tech', () => {
    expect(component.slotLabel('Head')).toBe('Head: empty');
  });

  it('purchase cue fires when levels are bought', () => {
    const audio = createAudioServiceMock(['cue']);
    (component as any).audio = audio;
    spyOnProperty(component, 'selectedItem').and.returnValue({ name: 'Sword', reinforceLevel: 1 } as any);
    const up = spyOn(component, 'upgradeSelectedItemBy').and.returnValue(0);
    component.buy(1);
    expect(audio.cue).not.toHaveBeenCalled();
    up.and.returnValue(1);
    component.buy(1);
    expect(audio.cue).toHaveBeenCalledWith('purchase');
  });

  const makeItem = (slot: string, reinforceLevel = 0) => ({ name: slot, slot, level: 5, reinforceLevel, stats: [] }) as any;

  describe('preview view model', () => {

    beforeEach(() => {
      spyOn(component, 'getDpsIncrease').and.returnValue(0);
      spyOn(component, 'getEhpIncrease').and.returnValue(0);
    });

    it('computes once per selection and recomputes when selection changes', () => {
      mockPlayerService.playerSet.slots.set('Head', makeItem('Head'));
      mockPlayerService.playerSet.slots.set('Neck', makeItem('Neck', 4));
      const cost = spyOn(component, 'getUpgradeCost').and.callThrough();
      component.selectedSlot = 'Head';
      const a = component.preview!;
      component.preview; component.preview;
      expect(cost).toHaveBeenCalledTimes(1);
      component.selectedSlot = 'Neck';
      const b = component.preview!;
      expect(cost).toHaveBeenCalledTimes(2);
      expect(b.cost).toBeGreaterThan(a.cost);
    });

    it('recomputes when gold changes', () => {
      mockPlayerService.playerSet.slots.set('Head', makeItem('Head'));
      component.selectedSlot = 'Head';
      // The mock's gold is a getter-only property (already a spy), so drive that getter.
      let gold = 0;
      (Object.getOwnPropertyDescriptor(mockPlayerService, 'gold')!.get as jasmine.Spy).and.callFake(() => gold);
      const poor = component.preview!;
      expect(poor.affordableMax).toBe(0);
      expect(poor.reason1).toContain('more gold');
      gold = 1e12;
      const rich = component.preview!;
      expect(rich).not.toBe(poor);
      expect(rich.affordableMax).toBeGreaterThan(0);
      expect(rich.reason1).toBe('');
    });

    it('recomputes when a stat missing from the old key changes (fu-181)', () => {
      mockPlayerService.playerSet.slots.set('Head', makeItem('Head'));
      component.selectedSlot = 'Head';
      (mockPlayerService as any).player = { level: 5, strength: 10, stamina: 10, agility: 10, critChance: 1 };
      const a = component.preview!;
      expect(component.preview).toBe(a);
      (mockPlayerService as any).player.stamina = 50;
      const b = component.preview!;
      expect(b).not.toBe(a);
      (mockPlayerService as any).player.critChance = 9;
      expect(component.preview).not.toBe(b);
    });

    it('is undefined with no selection', () => {
      component.selectedSlot = undefined;
      expect(component.preview).toBeUndefined();
    });

    describe('x10 reason line (fu-183)', () => {
      const lines = () => Array.from(fixture.nativeElement.querySelectorAll('p.reason') as NodeListOf<HTMLElement>).map(e => e.textContent!.trim());
      const setup = (gold: () => number) => {
        mockPlayerService.playerSet.slots.set('Head', makeItem('Head'));
        component.selectedSlot = 'Head';
        (Object.getOwnPropertyDescriptor(mockPlayerService, 'gold')!.get as jasmine.Spy).and.callFake(gold);
      };

      it('shows Need N more gold for x10 when one level is affordable but ten are not', () => {
        let gold = 1e12;
        setup(() => gold);
        gold = component.preview!.cost;
        fixture.detectChanges();
        expect(component.preview!.reason1).toBe('');
        expect(lines().some(l => l.startsWith('x10: Need ') && l.endsWith('more gold'))).toBeTrue();
      });

      it('shows the x10 line below the single-level line when neither is affordable and the needs differ', () => {
        setup(() => 0);
        fixture.detectChanges();
        const pv = component.preview!;
        expect(pv.reason10).not.toBe(pv.reason1);
        expect(lines().some(l => l.startsWith('x10:'))).toBeTrue();
      });

      it('hides the x10 line when ten are affordable', () => {
        setup(() => 1e12);
        fixture.detectChanges();
        expect(lines().some(l => l.startsWith('x10:'))).toBeFalse();
      });
    });
  });

  it('redraws the x10 reason line as gold changes on its own (OnPush stale check)', fakeAsync(() => {
    // The OnPush child sits under an Eager host, so host.detectChanges() only redraws it if it was marked.
    const host = TestBed.createComponent(SmithingHostComponent);
    host.detectChanges();
    const child = host.componentInstance.child;
    spyOn(child, 'getDpsIncrease').and.returnValue(0);
    spyOn(child, 'getEhpIncrease').and.returnValue(0);
    mockPlayerService.playerSet.slots.set('Head', makeItem('Head'));
    child.selectedSlot = 'Head';
    let gold = 0;
    (Object.getOwnPropertyDescriptor(mockPlayerService, 'gold')!.get as jasmine.Spy).and.callFake(() => gold);
    host.detectChanges();
    const lines = () => Array.from(host.nativeElement.querySelectorAll('p.reason') as NodeListOf<HTMLElement>).map(e => e.textContent!.trim());
    expect(lines().some(l => l.includes('more gold'))).toBeTrue();
    gold = 1e12;
    // Drive the ngDoCheck path: the host pass runs the child's ngDoCheck, which marks it, so it redraws.
    host.detectChanges();
    expect(lines().some(l => l.includes('more gold'))).toBeFalse();
    host.destroy();
    discardPeriodicTasks();
  }));
});
