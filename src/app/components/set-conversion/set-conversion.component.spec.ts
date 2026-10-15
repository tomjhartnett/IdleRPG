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

    const playerSpy = jasmine.createSpyObj('PlayerManagementService', ['spendSetTokens', 'updateAllBonuses']);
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

    const itemGenSpy = jasmine.createSpyObj('ItemGeneratorService', ['generateItem', 'generateSetItem']);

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

  describe('rolling a set piece', () => {
    let tokens: number;
    let vault: any;

    beforeEach(() => {
      tokens = 100;
      vault = { sets: {}, lastModified: 0 };
      const ps: any = component.playerService;
      Object.defineProperty(ps, 'setTokens', { get: () => tokens, configurable: true });
      Object.defineProperty(ps, 'setVault', { get: () => vault, configurable: true });
      ps.player.level = 40;
      ps.spendSetTokens.and.callFake((n: number) => { if (tokens < n) return false; tokens -= n; return true; });
      itemGenService.generateSetItem = jasmine.createSpy('generateSetItem').and.callFake(
        (level: number, setId: string, setName: string, slot: string) => ({ name: setName + ' ' + slot, slot, setId, level, imagePath: 'x.webp' })
      ) as any;
    });

    it('costs exactly 15 and adds one unowned piece to the vault', () => {
      const total = component.piecesLeft;
      const item = component.rollPiece();
      expect(item).not.toBeNull();
      expect(tokens).toBe(85);
      expect(component.piecesLeft).toBe(total - 1);
      expect(vault.sets[item!.setId!][item!.slot]).toBeTruthy();
      expect(component.lastRoll?.name).toBe(item!.name);
      expect(itemGenService.generateSetItem).toHaveBeenCalledWith(40, item!.setId!, jasmine.any(String), item!.slot, jasmine.any(String));
    });

    it('never rolls a piece it already owns; with everything owned it makes an Ancient piece', () => {
      const total = component.piecesLeft;
      tokens = 15 * total;
      const seen = new Set<string>();
      for (let i = 0; i < total; i++) {
        const item = component.rollPiece()!;
        const key = item.setId + '/' + item.slot;
        expect(seen.has(key)).toBeFalse();
        seen.add(key);
      }
      expect(component.piecesLeft).toBe(0);
      expect(tokens).toBe(0);
      tokens = 100;
      expect(component.canRoll()).toBeTrue();
      const ancient = component.rollPiece()!;
      expect(ancient.ancient).toBeTrue();
      expect(component.lastRoll!.ancient).toBeTrue();
      expect(tokens).toBe(85);
    });

    it('is disabled with too few tokens', () => {
      tokens = 14;
      expect(component.canRoll()).toBeFalse();
      expect(component.rollPiece()).toBeNull();
      expect(tokens).toBe(14);
      tokens = 15;
      expect(component.canRoll()).toBeTrue();
    });
  });
});
