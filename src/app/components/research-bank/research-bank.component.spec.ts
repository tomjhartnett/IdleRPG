import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ResearchBankComponent } from './research-bank.component';
import { PlayerManagementService } from '../../services/player-management.service';

describe('ResearchBankComponent', () => {
  let component: ResearchBankComponent;
  let fixture: ComponentFixture<ResearchBankComponent>;
  let playerService: jasmine.SpyObj<PlayerManagementService>;

  beforeEach(async () => {
    const playerSpy = jasmine.createSpyObj('PlayerManagementService', [
      'awardResearchCredits',
      'purchaseResearchUpgrade',
      'getResearchUpgradeCost',
      'isResearchMaxed'
    ], {
      researchCredits: 100,
      researchUpgrades: {
        combatMastery: 1,
        defensiveTraining: 2,
        treasureHunter: 0,
        quickLearner: 1,
        exp: 0
      }
    });

    await TestBed.configureTestingModule({
      declarations: [ ResearchBankComponent ],
      providers: [
        { provide: PlayerManagementService, useValue: playerSpy }
      ]
    })
    .compileComponents();

    playerService = TestBed.inject(PlayerManagementService) as jasmine.SpyObj<PlayerManagementService>;
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ResearchBankComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have upgrade bonuses defined', () => {
    expect(component.upgrades).toBeDefined();
    const upgradeKeys = Object.keys(component.upgrades);
    expect(upgradeKeys.length).toBeGreaterThan(0);
  });

  it('should calculate upgrade bonus', () => {
    const bonus = component.getUpgradeBonus('combatMastery');
    expect(bonus).toBeGreaterThanOrEqual(0);
  });
});

