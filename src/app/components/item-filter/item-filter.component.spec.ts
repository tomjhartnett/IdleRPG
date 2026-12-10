import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { ItemFilterComponent } from './item-filter.component';
import { ItemFilterService } from '../../services/item-filter.service';
import { SaveSlotManagerService } from '../../services/save-slot-manager.service';
import { TutorialService } from '../../services/tutorial.service';
import { PrestigeService } from '../../services/prestige.service';
import { of, BehaviorSubject } from 'rxjs';
import { createTutorialServiceMock } from '../../testing/tutorial-service.mock';
import { createItemFilterServiceMock, createSaveSlotManagerServiceMock } from '../../testing/mock-services';

describe('ItemFilterComponent', () => {
  let component: ItemFilterComponent;
  let fixture: ComponentFixture<ItemFilterComponent>;
  let filterService: jasmine.SpyObj<ItemFilterService>;
  let saveSlotService: jasmine.SpyObj<SaveSlotManagerService>;

  beforeEach(async () => {
    const filterSpy = createItemFilterServiceMock([
      'setAutoEquip',
      'setFiltering',
      'setAutoUpgradeSetItems',
      'updateWeight',
      'setWeights'
    ], {
      isFiltering: false,
      isAutoEquiping: false,
      autoUpgradeSetItems: true,
      _weights: [
        { stat: 'Strength', weight: 1 },
        { stat: 'Agility', weight: 1 }
      ]
    });

    const saveSpy = createSaveSlotManagerServiceMock([
      'getSettingsValue',
      'updateItemFilter'
    ]);

    saveSpy.getSettingsValue.and.returnValue({
      itemFilter: {
        onlyUpgrades: false,
        isFiltering: false,
        autoUpgradeSetItems: true
      }
    });

    const tutorialServiceMock = createTutorialServiceMock();

    const prestigeServiceMock = {
      addXp: jasmine.createSpy('addXp')
    };

    await TestBed.configureTestingModule({
      declarations: [ ItemFilterComponent ],
      imports: [ FormsModule ],
      providers: [
        { provide: ItemFilterService, useValue: filterSpy },
        { provide: SaveSlotManagerService, useValue: saveSpy },
        { provide: TutorialService, useValue: tutorialServiceMock },
        { provide: PrestigeService, useValue: prestigeServiceMock }
      ]
    })
    .compileComponents();

    filterService = TestBed.inject(ItemFilterService) as jasmine.SpyObj<ItemFilterService>;
    saveSlotService = TestBed.inject(SaveSlotManagerService) as jasmine.SpyObj<SaveSlotManagerService>;
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ItemFilterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load filter settings on init', () => {
    expect(saveSlotService.getSettingsValue).toHaveBeenCalled();
  });

  it('should toggle auto equip', () => {
    component.autoEquip();
    expect(filterService.setAutoEquip).toHaveBeenCalled();
    expect(saveSlotService.updateItemFilter).toHaveBeenCalled();
  });

  it('should toggle filtering', () => {
    component.changeWeights(true);
    expect(filterService.setFiltering).toHaveBeenCalled();
    expect(saveSlotService.updateItemFilter).toHaveBeenCalled();
  });

  it('should toggle auto upgrade set items', () => {
    component.toggleAutoUpgradeSetItems();
    expect(filterService.setAutoUpgradeSetItems).toHaveBeenCalled();
    expect(saveSlotService.updateItemFilter).toHaveBeenCalled();
  });

  it('should display stat weights', () => {
    expect(component.weights.length).toBeGreaterThan(0);
  });


  it('should show auto equip checkbox state', () => {
    const isAutoEquip = component.autoEquipItems;
    expect(typeof isAutoEquip).toBe('boolean');
  });

  it('should show filtering checkbox state', () => {
    const isFiltering = component.autoFilterItems;
    expect(typeof isFiltering).toBe('boolean');
  });

  it('should show auto upgrade set items checkbox state', () => {
    const autoUpgrade = component.autoUpgradeSetItems;
    expect(typeof autoUpgrade).toBe('boolean');
  });

  it('shows a service-side change under OnPush without a manual refresh', () => {
    expect(fixture.nativeElement.querySelector('.presets')).toBeNull();
    // The mock's props are getter-only, so change the value through the getter spy.
    (Object.getOwnPropertyDescriptor(filterService, 'isFiltering')!.get as jasmine.Spy).and.returnValue(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.presets')).not.toBeNull();
  });

  it('should save settings when toggling options', () => {
    component.autoEquip();
    expect(saveSlotService.updateItemFilter).toHaveBeenCalled();
  });
});

