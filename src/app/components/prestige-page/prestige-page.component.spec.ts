import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { PrestigePageComponent } from './prestige-page.component';
import { PrestigeService } from '../../services/prestige.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { PlayerManagementService } from '../../services/player-management.service';

describe('PrestigePageComponent', () => {
  let component: PrestigePageComponent;
  let fixture: ComponentFixture<PrestigePageComponent>;
  let mockPrestigeService: jasmine.SpyObj<PrestigeService>;
  let mockCombatService: jasmine.SpyObj<CombatManagerService>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;

  beforeEach(async () => {
    mockPrestigeService = jasmine.createSpyObj('PrestigeService',
      ['getPaths', 'selectPath', 'chooseOption', 'getCurrentPath', 'getTotalPrestigeXP', 'getAvailableXP', 'spendXpOnPath', 'calculatePrestigeBonuses', 'getSelectedOptions', 'getRefundFor'],
      {}
    );
    mockPrestigeService.getPaths.and.returnValue([]);
    mockPrestigeService.getCurrentPath.and.returnValue(undefined);
    mockPrestigeService.getTotalPrestigeXP.and.returnValue(0);
    mockPrestigeService.getAvailableXP.and.returnValue(0);
    mockPrestigeService.calculatePrestigeBonuses.and.returnValue({});
    mockPrestigeService.getSelectedOptions.and.returnValue([]);
    mockPrestigeService.getRefundFor.and.returnValue(0);
    Object.assign(mockPrestigeService, { paragonLevel: 0, paragonPoints: 0, paragonXp: 0, paragonXpToNext: 500, allTiersBought: false });
    (mockPrestigeService as any).paragonPointsSpent = () => 0;
    (mockPrestigeService as any).getParagonStat = () => 0;

    mockCombatService = jasmine.createSpyObj('CombatManagerService', ['rebirth']);

    mockPlayerService = jasmine.createSpyObj('PlayerManagementService', ['applyPrestigeBonuses']);

    await TestBed.configureTestingModule({
      declarations: [ PrestigePageComponent ],
      providers: [
        { provide: PrestigeService, useValue: mockPrestigeService },
        { provide: CombatManagerService, useValue: mockCombatService },
        { provide: PlayerManagementService, useValue: mockPlayerService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PrestigePageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
