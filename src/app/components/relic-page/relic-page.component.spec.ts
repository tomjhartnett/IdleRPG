import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChangeDetectorRef, NO_ERRORS_SCHEMA } from '@angular/core';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { RelicPageComponent } from './relic-page.component';
import { RelicManagerService } from '../../services/relic-manager.service';
import { BehaviorSubject, Subject } from 'rxjs';
import { PlayerManagementService } from '../../services/player-management.service';
import { createAudioServiceMock, createRelicManagerServiceMock } from '../../testing/mock-services';

describe('RelicPageComponent', () => {
  let component: RelicPageComponent;
  let fixture: ComponentFixture<RelicPageComponent>;
  let mockRelicService: jasmine.SpyObj<RelicManagerService>;
  let relicsSubject: BehaviorSubject<any[]>;
  let equippedSubject: BehaviorSubject<string | null>;
  let plainDetect: (c?: boolean) => void;

  beforeEach(async () => {
    relicsSubject = new BehaviorSubject<any[]>([]);
    equippedSubject = new BehaviorSubject<string | null>(null);
    const ascendedSubject = new Subject<any>();

    mockRelicService = createRelicManagerServiceMock(
      ['equipRelic', 'unequipRelic', 'getRelics', 'getEquipped'],
      {
        relics$: relicsSubject.asObservable(),
        equipped$: equippedSubject.asObservable(),
        ascended$: ascendedSubject.asObservable()
      }
    );
    mockRelicService.getRelics.and.returnValue(relicsSubject.asObservable());
    mockRelicService.getEquipped.and.returnValue(equippedSubject.asObservable());

    await TestBed.configureTestingModule({
      declarations: [ RelicPageComponent, CompactNumberPipe ],
      providers: [
        { provide: RelicManagerService, useValue: mockRelicService },
        { provide: PlayerManagementService, useValue: { player: { level: 300, peakLevel: 380 } } }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RelicPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    // The component is OnPush: specs that poke fields directly mark it dirty first; the OnPush specs use plainDetect.
    plainDetect = fixture.detectChanges.bind(fixture);
    fixture.detectChanges = (c?: boolean) => {
      fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
      plainDetect(c);
    };
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('OnPush updates', () => {
    const relic = (o: any = {}) => ({ id: 'r1', name: 'Totem of Precision', level: 1, xp: 0, xpToNext: 10, perLevel: 1, effectLabel: 'x', ascended: false, ...o } as any);
    const cardText = () => fixture.nativeElement.textContent as string;

    it('shows relics pushed by the service', () => {
      relicsSubject.next([relic({ name: 'Orb of Testing' })]);
      plainDetect();
      expect(cardText()).toContain('Orb of Testing');
    });

    it('shows a relic ascending when the service pushes the change', () => {
      relicsSubject.next([relic()]);
      plainDetect();
      expect(cardText()).not.toContain('Ascended (always active)');
      relicsSubject.next([relic({ ascended: true })]);
      plainDetect();
      expect(cardText()).toContain('Ascended (always active)');
    });

    it('shows the equipped slot pushed by the service', () => {
      relicsSubject.next([relic()]);
      equippedSubject.next(null);
      plainDetect();
      expect(cardText()).not.toContain('Equipped, slot 1');
      equippedSubject.next('r1');
      plainDetect();
      expect(fixture.nativeElement.innerHTML).toContain('Equipped, slot 1');
    });

    it('shows materials that change without a stream', () => {
      relicsSubject.next([relic({ ascended: true })]);
      (mockRelicService as any).awakeningUnlocked = true;
      Object.assign(mockRelicService as any, { canAwaken: () => false, nextAwakenCost: () => 10000 });
      (mockRelicService as any).relicMaterials = 11;
      plainDetect();
      expect(cardText()).toContain('11');
      (mockRelicService as any).relicMaterials = 4321;
      plainDetect();
      expect(cardText()).toContain('4,321');
    });
  });

  it("renders an icon for each known relic", () => {
    (mockRelicService.getRelics() as any);
    component.relics = [{id: "r1", name: "Totem of Precision", level: 1, xp: 0, xpToNext: 10, perLevel: 1, effectLabel: "x", ascended: false} as any];
    fixture.detectChanges();
    const img: HTMLImageElement = fixture.nativeElement.querySelector("img.relic-icon");
    expect(img).toBeTruthy();
    expect(img.src).toContain("/assets/gen/relics/rel_totem_of_precision.webp");
    expect(img.alt).toContain("Totem of Precision");
  });


  describe("awakening locked card", () => {
    const q = (id: string) => fixture.nativeElement.querySelector('[data-testid="' + id + '"]');
    const relic = (ascended: boolean) => ({id: "r1", name: "R", level: 1, xp: 0, xpToNext: 10, perLevel: 1, effectLabel: "x", ascended} as any);

    it("shows with all-ascended wording when locked", () => {
      (mockRelicService as any).awakeningUnlocked = false;
      (mockRelicService as any).awakeningUnlockLevel = 400;
      component.relics = [relic(true)];
      fixture.detectChanges();
      expect(q("awaken-locked-card")).toBeTruthy();
      expect(q("awaken-locked").textContent).toContain("All relics ascended.");
      expect(q("awaken-locked").textContent).toContain("level 400");
      expect(q("awaken-peak").textContent).toContain("380");
    });

    it("uses the short line when not all are ascended", () => {
      (mockRelicService as any).awakeningUnlocked = false;
      (mockRelicService as any).awakeningUnlockLevel = 400;
      component.relics = [relic(false)];
      fixture.detectChanges();
      expect(q("awaken-locked").textContent).not.toContain("All relics ascended");
    });

    it("is hidden when unlocked", () => {
      (mockRelicService as any).awakeningUnlocked = true;
      component.relics = [relic(false)];
      fixture.detectChanges();
      expect(q("awaken-locked-card")).toBeNull();
    });
  });

  describe("B15 actions", () => {
    const q = (id: string) => fixture.nativeElement.querySelector('[data-testid="' + id + '"]');
    const relic = (o: any = {}) => ({id: "r1", name: "R", level: 1, xp: 0, xpToNext: 10, perLevel: 1, effectLabel: "x", ascended: false, ...o} as any);

    it("fires the relicEquip cue on equip", () => {
      const audio = createAudioServiceMock(['cue']);
      (component as any).audio = audio;
      component.onEquip(relic());
      expect(audio.cue).toHaveBeenCalledWith('relicEquip');
    });

    it("equips an idle relic and says only equipped gain XP", () => {
      component.onEquip(relic());
      expect(mockRelicService.equipRelic).toHaveBeenCalledWith("r1");
      expect(component.notice).toContain("Only equipped relics gain XP");
    });

    it("unequips an equipped relic on click", () => {
      (mockRelicService as any).unequipRelic = jasmine.createSpy("unequipRelic");
      component.equippedId = "r1";
      component.onEquip(relic());
      expect((mockRelicService as any).unequipRelic).toHaveBeenCalledWith("r1");
      expect(component.notice).toContain("keeps its XP");
    });

    it("explains why ascended cards ignore clicks", () => {
      component.onEquip(relic({ascended: true}));
      expect(mockRelicService.equipRelic).not.toHaveBeenCalled();
      expect(component.notice).toContain("ascended");
    });

    it("shows a state label per card", () => {
      component.equippedId = "r1";
      expect(component.stateLabel(relic())).toContain("Equipped");
      expect(component.stateLabel(relic({id: "r2"}))).toContain("Idle");
      expect(component.stateLabel(relic({ascended: true}))).toContain("Ascended");
    });

    it("awaken needs two clicks and shows a can't-afford reason", () => {
      const awaken = jasmine.createSpy("awaken").and.returnValue(true);
      Object.assign(mockRelicService as any, {
        awakeningUnlocked: true, relicMaterials: 5, awaken,
        nextAwakenCost: () => 10, canAwaken: () => false
      });
      const r = relic({ascended: true});
      component.relics = [r];
      fixture.detectChanges();
      expect(q("awaken-reason").textContent).toContain("Need 5 more");
      (mockRelicService as any).canAwaken = () => true;
      const ev = new Event("click");
      component.onAwaken(r, ev);
      expect(awaken).not.toHaveBeenCalled();
      component.onAwaken(r, ev);
      expect(awaken).toHaveBeenCalledWith("r1");
      expect(component.notice).toContain("awakened");
    });
  });

  describe("keyboard on cards and inner buttons", () => {
    const relic = (o: any = {}) => ({id: "r1", name: "R", level: 1, xp: 0, xpToNext: 10, perLevel: 1, effectLabel: "x", ascended: false, ...o} as any);
    const press = (el: Element, key: string) => {
      const ev = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      fixture.detectChanges();
      return ev;
    };

    ["Enter", " "].forEach(key => {
      const name = key === " " ? "Space" : key;

      it(name + " on the card equips the relic", () => {
        component.relics = [relic()];
        fixture.detectChanges();
        const ev = press(fixture.nativeElement.querySelector(".relic-select"), key);
        expect(mockRelicService.equipRelic).toHaveBeenCalledWith("r1");
        // Space must not also scroll the page; Enter has no default to stop.
        expect(ev.defaultPrevented).toBe(key === " ");
      });

      it(name + " card keeps no interactive control nested in a role=button", () => {
        Object.assign(mockRelicService as any, { secondSlotUnlocked: true });
        component.relics = [relic()];
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector("[role=button] button")).toBeNull();
      });

      it(name + " on the Awaken button asks, then confirms, without running the card action", () => {
        const awaken = jasmine.createSpy("awaken").and.returnValue(true);
        Object.assign(mockRelicService as any, {
          awakeningUnlocked: true, relicMaterials: 50, awaken,
          nextAwakenCost: () => 10, canAwaken: () => true
        });
        component.relics = [relic({ascended: true})];
        fixture.detectChanges();
        const btn = () => fixture.nativeElement.querySelector(".awaken-btn") as HTMLElement;
        const onEquip = spyOn(component, "onEquip").and.callThrough();
        const ev = press(btn(), key);
        expect(ev.defaultPrevented).toBeFalse();
        // A real browser turns Enter/Space on a button into a click when keydown is not prevented.
        btn().click();
        expect(component.confirmingId).toBe("r1");
        press(btn(), key);
        expect(component.confirmingId).toBe("r1");
        btn().click();
        expect(awaken).toHaveBeenCalledWith("r1");
        expect(onEquip).not.toHaveBeenCalled();
      });

      it(name + " on the Slot 2 button changes only slot 2", () => {
        Object.assign(mockRelicService as any, { secondSlotUnlocked: true });
        component.relics = [relic()];
        fixture.detectChanges();
        const btn = fixture.nativeElement.querySelector(".slot2-btn") as HTMLElement;
        const ev = press(btn, key);
        expect(ev.defaultPrevented).toBeFalse();
        btn.click();
        expect(mockRelicService.equipRelic).toHaveBeenCalledTimes(1);
        expect(mockRelicService.equipRelic).toHaveBeenCalledWith("r1", 2);
      });
    });
  });
});
