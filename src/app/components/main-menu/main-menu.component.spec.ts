import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { MainMenuComponent } from './main-menu.component';
import { SaveSlotManagerService } from '../../services/save-slot-manager.service';
import { of } from 'rxjs';

describe('MainMenuComponent', () => {
  let component: MainMenuComponent;
  let fixture: ComponentFixture<MainMenuComponent>;
  let saveSlotService: jasmine.SpyObj<SaveSlotManagerService>;

  beforeEach(async () => {
    const saveSpy = jasmine.createSpyObj('SaveSlotManagerService', [
      'getAllSlots',
      'deleteSlot',
      'loadSlot',
      'createNewGame',
      'setCurrentSlot'
    ]);

    // getAllSlots returns an array, not an observable
    saveSpy.getAllSlots.and.returnValue([
      { slot: 1, className: 'warrior', level: 10, timestamp: Date.now() },
      { slot: 2, className: null, level: 0, timestamp: 0 },
      { slot: 3, className: 'mage', level: 5, timestamp: Date.now() }
    ]);

    await TestBed.configureTestingModule({
      declarations: [ MainMenuComponent ],
      imports: [ RouterTestingModule ],
      providers: [
        { provide: SaveSlotManagerService, useValue: saveSpy }
      ]
    })
    .compileComponents();

    saveSlotService = TestBed.inject(SaveSlotManagerService) as jasmine.SpyObj<SaveSlotManagerService>;
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(MainMenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load save slots on init', () => {
    expect(saveSlotService.getAllSlots).toHaveBeenCalled();
  });

  it('should have save slot data', () => {
    expect(component.saveSlots).toBeDefined();
    expect(component.saveSlots.length).toBeGreaterThan(0);
  });
});

