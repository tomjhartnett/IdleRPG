import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { CombatPageComponent } from './combat-page.component';
import { CombatManagerService } from '../../services/combat-manager.service';
import { PlayerManagementService } from '../../services/player-management.service';
import { Player, Monster } from '../../models/entity.model';
import { Weapon } from '../../models/item.model';
import { AudioService } from '../../services/audio.service';
import { SaveSlotManagerService } from '../../services/save-slot-manager.service';
import { InventorySet } from '../../models/inventory-set.model';
import { createCombatManagerServiceMock, createPlayerManagementServiceMock } from '../../testing/mock-services';

describe('CombatPageComponent', () => {
  let component: CombatPageComponent;
  let fixture: ComponentFixture<CombatPageComponent>;
  let mockCombatService: jasmine.SpyObj<CombatManagerService>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;

  beforeEach(async () => {
    const mockPlayer = new Player(new InventorySet(), 1);
    const mockMonster = new Monster(1, 'Common', 0, 1);
    const mockWeapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 1, [], [], 'Common');

    mockCombatService = createCombatManagerServiceMock(
      ['nextMonster'],
      {
        _currentMonster: mockMonster,
        _currentMonsterWeapon: mockWeapon,
        combatActive: true,
        recentAttacks: []
      }
    );

    mockPlayerService = createPlayerManagementServiceMock(
      [],
      {
        player: mockPlayer
      }
    );

    await TestBed.configureTestingModule({
      declarations: [ CombatPageComponent ],
      providers: [
        { provide: CombatManagerService, useValue: mockCombatService },
        { provide: PlayerManagementService, useValue: mockPlayerService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CombatPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
  it('always renders the prize column with the loot feed inside, so nothing shifts between fights', () => {
    const host = fixture.nativeElement as HTMLElement;
    const prize = host.querySelector('.left-panel');
    expect(prize).not.toBeNull();
    expect(prize!.querySelector('app-player-info-panel')).not.toBeNull();
    expect(prize!.querySelector('app-loot-feed')).not.toBeNull();
    expect(host.querySelector('.encounter-region app-wall-advisor')).not.toBeNull();
    expect(host.querySelector('.top-row')).not.toBeNull();
    expect(host.querySelector('.speed-control')).toBeNull();
  });
  it("describes pace against the best boss time", () => {
    const p = (delta: number | null) => ({ level: 10, recordSeconds: 50, currentSeconds: 60, delta });
    expect(component.vsBestText(p(null))).toBe("");
    expect(component.vsBestText(p(0))).toBe("Best pace");
    expect(component.vsBestText(p(75))).toBe("1m 15s ahead of your best");
    expect(component.vsBestText(p(-12))).toBe("12s behind your best");
  });

  it("has no vs-best chip before a boss is cleared", () => {
    expect(component.vsBest).toBeNull();
  });

  it("maps live engine statuses to status icon ids with a stable array while unchanged", () => {
    const svc = mockCombatService as any;
    Object.defineProperty(svc, 'phase', { value: 'fighting', configurable: true });
    Object.defineProperty(svc, 'engine', { value: { statuses: { shield: {}, slow: {}, dodge: {} } }, configurable: true });
    expect(component.playerStatuses).toEqual(['shielded']);
    expect(component.monsterStatuses).toEqual(['frozen']);
    expect(component.playerStatuses).toBe(component.playerStatuses);
    Object.defineProperty(svc, 'phase', { value: 'won', configurable: true });
    expect(component.playerStatuses).toEqual([]);
  });

  it("exposes the selected title", () => {
    expect(component.selectedTitle).toBeNull();
  });

  describe('manual Equip', () => {
    let cue: jasmine.Spy;
    beforeEach(() => {
      cue = spyOn(TestBed.inject(AudioService), 'cue');
      spyOn(TestBed.inject(SaveSlotManagerService), 'saveCurrentSlot').and.resolveTo();
      const svc = mockCombatService as any;
      svc.generateMonster = svc.generateMonster ?? jasmine.createSpy('generateMonster');
      spyOn(mockPlayerService.player, 'equipItem');
    });

    it('plays the equip cue when a reward item is equipped', async () => {
      (mockCombatService as any)._rewardItem = new Weapon('Axe', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Axe', 1, [], [], 'Common');
      await component.equip();
      expect(cue).toHaveBeenCalledOnceWith('equip');
    });

    it('does not play the equip cue when there is no reward item', async () => {
      (mockCombatService as any)._rewardItem = undefined;
      await component.equip();
      expect(cue).not.toHaveBeenCalled();
    });
  });
});
