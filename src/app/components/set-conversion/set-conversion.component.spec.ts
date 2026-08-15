import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SetConversionComponent } from './set-conversion.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { ItemGeneratorService } from '../../services/item-generator.service';
import { InventorySet } from '../../models/inventory-set.model';

describe('SetConversionComponent', () => {
  let component: SetConversionComponent;
  let fixture: ComponentFixture<SetConversionComponent>;
  let playerService: jasmine.SpyObj<PlayerManagementService>;
  let itemGenService: jasmine.SpyObj<ItemGeneratorService>;

  beforeEach(async () => {
    const mockInventorySet = new InventorySet();
    // Properly structure the setVault with actual set data
    const mockSetVault = {
      sets: {
        'basic_warrior': { 'Main Hand': null, 'Chest': null, 'Legs': null },
        'forest_ranger': { 'Main Hand': null, 'Head': null, 'Chest': null }
      }
    };

    const mockPlayer = {
      inventorySet: mockInventorySet,
      setVault: mockSetVault
    };

    const playerSpy = jasmine.createSpyObj('PlayerManagementService', ['spendSetTokens']);
    Object.defineProperty(playerSpy, 'setTokens', { get: () => 100, configurable: true });
    Object.defineProperty(playerSpy, 'inventorySet', { get: () => mockInventorySet, configurable: true });
    Object.defineProperty(playerSpy, 'player', {
      get: () => mockPlayer,
      configurable: true
    });
    Object.defineProperty(playerSpy, 'setVault', {
      get: () => mockSetVault,
      configurable: true
    });

    const itemGenSpy = jasmine.createSpyObj('ItemGeneratorService', ['generateItem']);

    await TestBed.configureTestingModule({
      declarations: [ SetConversionComponent ],
      providers: [
        { provide: PlayerManagementService, useValue: playerSpy },
        { provide: ItemGeneratorService, useValue: itemGenSpy }
      ]
    })
    .compileComponents();

    playerService = TestBed.inject(PlayerManagementService) as jasmine.SpyObj<PlayerManagementService>;
    itemGenService = TestBed.inject(ItemGeneratorService) as jasmine.SpyObj<ItemGeneratorService>;
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SetConversionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should list available sets', () => {
    const sets = component.getSets();
    expect(sets.length).toBeGreaterThan(0);
  });

  it('should get pieces for a set', () => {
    const sets = component.getSets();
    if (sets.length > 0) {
      const pieces = component.getPiecesForSet(sets[0].id);
      expect(pieces.length).toBeGreaterThan(0);
    }
  });

  it('should check if player can convert', () => {
    const sets = component.getSets();
    if (sets.length > 0) {
      const canConvert = component.canConvert(sets[0].id);
      expect(typeof canConvert).toBe('boolean');
    }
  });
});

