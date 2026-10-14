import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { RelicPageComponent } from './relic-page.component';
import { RelicManagerService } from '../../services/relic-manager.service';
import { BehaviorSubject, Subject } from 'rxjs';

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
        { provide: RelicManagerService, useValue: mockRelicService }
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

});
