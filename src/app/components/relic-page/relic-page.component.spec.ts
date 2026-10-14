import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { RelicPageComponent } from './relic-page.component';
import { RelicManagerService } from '../../services/relic-manager.service';
import { BehaviorSubject, Subject } from 'rxjs';
import { PlayerManagementService } from '../../services/player-management.service';

describe('RelicPageComponent', () => {
  let component: RelicPageComponent;
  let fixture: ComponentFixture<RelicPageComponent>;
  let mockRelicService: jasmine.SpyObj<RelicManagerService>;

  beforeEach(async () => {
    const relicsSubject = new BehaviorSubject<any[]>([]);
    const equippedSubject = new BehaviorSubject<string | null>(null);
    const ascendedSubject = new Subject<any>();

    mockRelicService = jasmine.createSpyObj('RelicManagerService',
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
      declarations: [ RelicPageComponent ],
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
  });

  it('should create', () => {
    expect(component).toBeTruthy();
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
});
