import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { PlayerBestiaryComponent } from './player-bestiary.component';
import { PlayerManagementService } from '../../services/player-management.service';

describe('PlayerBestiaryComponent', () => {
  let component: PlayerBestiaryComponent;
  let fixture: ComponentFixture<PlayerBestiaryComponent>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;

  beforeEach(async () => {
    mockPlayerService = jasmine.createSpyObj('PlayerManagementService',
      ['getBonusForStat'],
      {
        bestiary: {},
        bestiaryKillCount: 0
      }
    );
    mockPlayerService.getBonusForStat.and.returnValue({ flat: 0, percent: 0 });

    await TestBed.configureTestingModule({
      declarations: [ PlayerBestiaryComponent ],
      providers: [
        { provide: PlayerManagementService, useValue: mockPlayerService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PlayerBestiaryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
