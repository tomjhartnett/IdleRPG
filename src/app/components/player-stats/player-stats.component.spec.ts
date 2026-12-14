import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { ComponentFixture, TestBed, fakeAsync, tick, discardPeriodicTasks } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { PlayerStatsComponent } from './player-stats.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { TutorialService } from '../../services/tutorial.service';
import { PrestigeService } from '../../services/prestige.service';
import { Player } from '../../models/entity.model';
import { InventorySet } from '../../models/inventory-set.model';
import { OfflineProgressService } from '../../services/offline-progress.service';
import { createTutorialServiceMock } from '../../testing/tutorial-service.mock';
import { createCombatManagerServiceMock, createPlayerManagementServiceMock } from '../../testing/mock-services';

// The OnPush panel sits under an Eager host: a root-fixture detectChanges always redraws an OnPush
// component, so only host.detectChanges() proves the panel marked itself dirty.
@Component({
  template: `<app-player-stats></app-player-stats>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class PlayerStatsHostComponent {}

describe('PlayerStatsComponent', () => {
  let component: PlayerStatsComponent;
  let fixture: ComponentFixture<PlayerStatsComponent>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;
  let mockCombatService: jasmine.SpyObj<CombatManagerService>;
  let mockPlayer: Player;
  let rested = 0;
  let gold = 100;

  beforeEach(async () => {
    mockPlayer = new Player(new InventorySet(), 1);

    mockPlayerService = createPlayerManagementServiceMock(
      [],
      {
        player: mockPlayer
      }
    );
    // A createSpyObj property getter keeps returning its first value after an assignment, so gold is a
    // plain read/write accessor over a local the specs can change.
    gold = 100;
    Object.defineProperty(mockPlayerService, 'gold', { get: () => gold, set: (v: number) => { gold = v; }, configurable: true });

    mockCombatService = createCombatManagerServiceMock(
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
      declarations: [ PlayerStatsComponent, PlayerStatsHostComponent, CompactNumberPipe ],
      providers: [
        { provide: PlayerManagementService, useValue: mockPlayerService },
        { provide: CombatManagerService, useValue: mockCombatService },
        { provide: TutorialService, useValue: tutorialServiceMock },
        { provide: PrestigeService, useValue: prestigeServiceMock },
        { provide: OfflineProgressService, useValue: { get restedXp() { return rested; } } }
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

  it('shows no rested segment or tag without rested XP', () => {
    rested = 0;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.xp-rested')).toBeNull();
    expect(fixture.nativeElement.querySelector('.rested-tag')).toBeNull();
  });

  it('shows a rested segment ahead of current XP, capped at the bar end', () => {
    const need = mockPlayer.xpToNextLevel;
    mockPlayer.xp = Math.floor(need * 0.2);
    rested = need * 0.3;
    fixture.detectChanges();
    expect(component.restedPercent).toBeCloseTo(30, 0);
    expect(fixture.nativeElement.querySelector('.xp-rested')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.rested-tag').textContent).toContain('Rested');
    rested = need * 5;
    expect(component.restedPercent).toBeLessThanOrEqual(100 - 19);
    rested = 0;
  });

  it('shows unspent skill points and a note when they increase', () => {
    mockPlayer.skillPoints = 0;
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.skill-points')).toBeNull();
    mockPlayer.skillPoints = 1;
    fixture.detectChanges();
    const row = (fixture.nativeElement as HTMLElement).querySelector('.skill-points');
    expect(row?.textContent).toContain('Skill points: 1');
    expect(component.skillNote).toBe('+1 skill point');
  });

  describe('OnPush stale values (fu-243)', () => {
    // The outer beforeEach drew a root fixture outside fakeAsync, which started the shared display tick
    // on a real timer. Destroy it so the last unsubscribe stops that timer and each fakeAsync spec
    // starts its own under the fake clock.
    beforeEach(() => fixture.destroy());

    const text = (host: ComponentFixture<unknown>, sel: string) =>
      (host.nativeElement.querySelector(sel)?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const rows = (host: ComponentFixture<unknown>) =>
      Array.from((host.nativeElement as HTMLElement).querySelectorAll('.stat-row')).map(r => (r.textContent ?? '').replace(/\s+/g, ' ').trim());

    it('redraws gold, level, HP and the undo button when the host runs a pass (ngDoCheck path)', fakeAsync(() => {
      const host = TestBed.createComponent(PlayerStatsHostComponent);
      host.detectChanges();
      expect(rows(host)).toContain('Gold: 100');
      expect(rows(host)).toContain('Level: 1');
      const undo = () => host.nativeElement.querySelector('.undo-equip') as HTMLButtonElement;
      expect(undo().disabled).toBeTrue();

      (mockPlayerService as any).gold = 2500;
      mockPlayer.level = 7;
      mockPlayer.currentHp = 5;
      Object.defineProperty(mockPlayerService, 'lastReplacedItem', { get: () => ({ name: 'Old Sword' }), configurable: true });
      host.detectChanges();

      expect(rows(host)).toContain('Gold: 2500');
      expect(rows(host)).toContain('Level: 7');
      expect(rows(host).some(r => r.startsWith('HP: 5 /'))).toBeTrue();
      expect(undo().disabled).toBeFalse();
      expect(undo().textContent).toContain('Undo: restore Old Sword');
      host.destroy();
      discardPeriodicTasks();
    }));

    it('redraws on the 250 ms timer with no parent pass (timer path)', fakeAsync(() => {
      const host = TestBed.createComponent(PlayerStatsHostComponent);
      host.detectChanges();
      expect(rows(host)).toContain('Gold: 100');

      (mockPlayerService as any).gold = 4000;
      const need = mockPlayer.xpToNextLevel;
      mockPlayer.xp = Math.floor(need / 2);
      // No host.detectChanges(): only the component's own timer can refresh the view.
      tick(250);

      expect(rows(host)).toContain('Gold: 4000');
      expect(host.nativeElement.querySelector('.xp-fill').style.width).toBe(Math.floor((mockPlayer.xp / need) * 100) + '%');
      host.destroy();
      discardPeriodicTasks();
    }));

    it('shows the Reforge button as ready once the weapon can be upgraded (timer path)', fakeAsync(() => {
      mockPlayer.level = 30;
      mockPlayer.inventorySet.slots.set('Main Hand', { level: 20, reforgeRank: 0, rarity: 'Epic' } as any);
      Object.defineProperty(mockPlayerService, 'canUpgradeWeapon', { get: () => false, configurable: true });
      const host = TestBed.createComponent(PlayerStatsHostComponent);
      host.detectChanges();
      const btn = () => host.nativeElement.querySelector('.reforge-button') as HTMLElement;
      expect(btn().classList).toContain('locked');

      Object.defineProperty(mockPlayerService, 'canUpgradeWeapon', { get: () => true, configurable: true });
      tick(250);

      expect(btn().classList).toContain('ready');
      expect(btn().classList).not.toContain('locked');
      host.destroy();
      discardPeriodicTasks();
    }));

    it('clears the skill-point note after its timeout without a parent pass', fakeAsync(() => {
      mockPlayer.skillPoints = 0;
      const host = TestBed.createComponent(PlayerStatsHostComponent);
      host.detectChanges();
      mockPlayer.skillPoints = 2;
      host.detectChanges();
      expect(text(host, '.skill-note')).toBe('+2 skill points');

      tick(2750);

      expect(text(host, '.skill-note')).toBe('');
      host.destroy();
      discardPeriodicTasks();
    }));
  });

  describe('dps (fu-171)', () => {
    it('uses the average hit over the attack speed, like the engine', () => {
      // (9 + 18) / 2 / 0.87 = 15.517...
      expect(component.dps({ minDmg: 9, maxDmg: 18, attSpd: 0.87 })).toBe('15.52');
    });
    it('shows a dash for a zero attack speed', () => {
      expect(component.dps({ minDmg: 9, maxDmg: 18, attSpd: 0 })).toBe('—');
    });
  });

  describe('reforge bar visibility', () => {
    it('is hidden at a low level with no stars, even when the weapon could be upgraded', () => {
      mockPlayer.level = 3;
      mockPlayer.inventorySet.slots.set('Main Hand', { level: 3, reforgeRank: 0, rarity: 'Epic' } as any);
      Object.defineProperty(mockPlayerService, 'canUpgradeWeapon', { get: () => true, configurable: true });
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.reforge-button')).toBeNull();
    });

    it('appears at level 25, is not red, and stays once seen', () => {
      mockPlayer.level = 25;
      mockPlayer.inventorySet.slots.set('Main Hand', { level: 20, reforgeRank: 0, rarity: 'Epic' } as any);
      Object.defineProperty(mockPlayerService, 'canUpgradeWeapon', { get: () => true, configurable: true });
      fixture.detectChanges();
      const btn = fixture.nativeElement.querySelector('.reforge-button') as HTMLElement;
      expect(btn).not.toBeNull();
      expect(btn.classList).not.toContain('red');
      mockPlayer.level = 1;
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.reforge-button')).not.toBeNull();
    });
  });

  describe('reforge star cap', () => {
    function equip(level: number, rank: number, rarity = 'Mythic') {
      mockPlayer.level = 200;
      mockPlayer.inventorySet.slots.set('Main Hand', { level, reforgeRank: rank, rarity } as any);
    }
    function setCap(capped: boolean, cap: number) {
      Object.defineProperty(mockPlayerService, 'reforgeCapped', { get: () => capped, configurable: true });
      Object.defineProperty(mockPlayerService, 'reforgeRankCap', { get: () => cap, configurable: true });
      Object.defineProperty(mockPlayerService, 'canUpgradeWeapon', { get: () => !capped, configurable: true });
      Object.defineProperty(mockPlayerService, 'nextWeaponTier', { get: () => capped ? null : { label: 'Mythic ★3' }, configurable: true });
    }

    it('shows a locked cap label and title when capped', () => {
      equip(35, 3);
      setCap(true, 3);
      fixture.detectChanges();
      const btn = fixture.nativeElement.querySelector('.reforge-button') as HTMLElement;
      expect(btn.textContent).toContain('Star cap reached (Mythic 3 stars)');
      expect(btn.classList).toContain('locked');
      expect(btn.title).toBe('Item level 35 allows at most 3 stars; equip a level 40+ weapon to reforge further');
    });

    it('shows a visible second line at the cap, and not when ready or locked', () => {
      equip(35, 3);
      setCap(true, 3);
      fixture.detectChanges();
      const hint = fixture.nativeElement.querySelector('.capped-hint') as HTMLElement;
      expect(hint.textContent).toContain('Equip a level 40+ weapon to go further');

      setCap(false, 3);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.capped-hint')).toBeNull();

      mockPlayer.level = 1;
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.capped-hint')).toBeNull();
    });

    it('uses the actual stars for a grandfathered over-cap weapon', () => {
      equip(35, 5);
      setCap(true, 3);
      fixture.detectChanges();
      const btn = fixture.nativeElement.querySelector('.reforge-button') as HTMLElement;
      expect(btn.textContent).toContain('Mythic 5 stars');
      expect(btn.title).toContain('at most 3 stars');
    });

    it('shows the max in the next-tier hint when Mythic and not capped', () => {
      equip(45, 2);
      setCap(false, 4);
      fixture.detectChanges();
      const hint = fixture.nativeElement.querySelector('.next-tier') as HTMLElement;
      expect(hint.textContent).toContain('max 4');
    });
  });
});
