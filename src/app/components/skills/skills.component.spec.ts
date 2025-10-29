import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { SkillsComponent } from './skills.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { Player } from '../../models/entity.model';
import { InventorySet } from '../../models/inventory-set.model';

describe('SkillsComponent', () => {
  let component: SkillsComponent;
  let fixture: ComponentFixture<SkillsComponent>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;
  let mockPlayer: Player;

  beforeEach(async () => {
    mockPlayer = new Player(new InventorySet(), 1);

    mockPlayerService = jasmine.createSpyObj('PlayerManagementService',
      ['addSkillPoint', 'removeSkillPoint'],
      {
        player: mockPlayer
      }
    );

    await TestBed.configureTestingModule({
      declarations: [ SkillsComponent ],
      providers: [
        { provide: PlayerManagementService, useValue: mockPlayerService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SkillsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
