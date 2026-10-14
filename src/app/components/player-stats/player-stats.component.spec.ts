import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { PlayerStatsComponent } from './player-stats.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { TutorialService } from '../../services/tutorial.service';
import { PrestigeService } from '../../services/prestige.service';
import { Player } from '../../models/entity.model';
import { InventorySet } from '../../models/inventory-set.model';
import { createTutorialServiceMock } from '../../testing/tutorial-service.mock';

describe('PlayerStatsComponent', () => {
  let component: PlayerStatsComponent;
  let fixture: ComponentFixture<PlayerStatsComponent>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;
  let mockCombatService: jasmine.SpyObj<CombatManagerService>;
  let mockPlayer: Player;

  beforeEach(async () => {
    mockPlayer = new Player(new InventorySet(), 1);

    mockPlayerService = jasmine.createSpyObj('PlayerManagementService',
      [],
      {
        player: mockPlayer,
        gold: 100
      }
    );

    mockCombatService = jasmine.createSpyObj('CombatManagerService',
      [],
      {
        showPercents: false
      }
    );

    const tutorialServiceMock = createTutorialServiceMock();

    const prestigeServiceMock = {
      addXp: jasmine.createSpy('addXp')
    };

    await TestBed.configureTestingModule({
      declarations: [ PlayerStatsComponent, CompactNumberPipe ],
      providers: [
        { provide: PlayerManagementService, useValue: mockPlayerService },
        { provide: CombatManagerService, useValue: mockCombatService },
        { provide: TutorialService, useValue: tutorialServiceMock },
        { provide: PrestigeService, useValue: prestigeServiceMock }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PlayerStatsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
