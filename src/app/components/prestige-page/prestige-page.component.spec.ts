import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { PrestigePageComponent } from './prestige-page.component';
import { createCombatManagerServiceMock, createPlayerManagementServiceMock } from '../../testing/mock-services';
import { buildPrestigeStub, PrestigeStub } from '../../testing/builders';
import { PrestigeService } from '../../services/prestige.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { PlayerManagementService } from '../../services/player-management.service';

@Component({
  template: `<app-prestige-page></app-prestige-page>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class StaleCheckHostComponent {}

describe('PrestigePageComponent', () => {
  let component: PrestigePageComponent;
  let fixture: ComponentFixture<PrestigePageComponent>;
  let mockPrestigeService: PrestigeStub & jasmine.SpyObj<PrestigeService>;
  let mockCombatService: jasmine.SpyObj<CombatManagerService>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;

  beforeEach(async () => {
    mockPrestigeService = jasmine.createSpyObj('PrestigeService',
      ['getPaths', 'selectPath', 'chooseOption', 'getCurrentPath', 'getTotalPrestigeXP', 'getAvailableXP', 'spendXpOnPath', 'calculatePrestigeBonuses', 'getSelectedOptions', 'getRefundFor'],
      {}
    );
    mockPrestigeService.getPaths.and.returnValue([]);
    mockPrestigeService.getCurrentPath.and.returnValue(undefined);
    mockPrestigeService.getTotalPrestigeXP.and.returnValue(0);
    mockPrestigeService.getAvailableXP.and.returnValue(0);
    mockPrestigeService.calculatePrestigeBonuses.and.returnValue({});
    mockPrestigeService.getSelectedOptions.and.returnValue([]);
    mockPrestigeService.getRefundFor.and.returnValue(0);
    Object.assign(mockPrestigeService, { paragonLevel: 0, paragonPoints: 0, paragonXp: 0, paragonXpToNext: 500, allTiersBought: false });
    (mockPrestigeService as any).paragonPointsSpent = () => 0;
    (mockPrestigeService as any).getParagonStat = () => 0;

    mockCombatService = createCombatManagerServiceMock(['rebirth']);

    mockPlayerService = createPlayerManagementServiceMock(['applyPrestigeBonuses']);

    await TestBed.configureTestingModule({
      declarations: [ PrestigePageComponent, CompactNumberPipe, StaleCheckHostComponent ],
      providers: [
        { provide: PrestigeService, useValue: mockPrestigeService },
        { provide: CombatManagerService, useValue: mockCombatService },
        { provide: PlayerManagementService, useValue: mockPlayerService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PrestigePageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
  const path = (over: any = {}) => ({ id: 'a', name: 'A', description: 'd', tierIndex: 1, xpSpent: 100, xpToNext: 200, selectedOptions: [undefined], tiers: [[{ id: 'o1', name: 'O1', description: '' }], [], []], ...over });

  it('counts unlocked tiers with no option chosen and shows the banner', () => {
    mockPrestigeService.getPaths.and.returnValue([path()] as any);
    fixture.detectChanges();
    expect(component.pendingChoices).toBe(1);
    expect(fixture.nativeElement.querySelector('[data-testid=pending-banner]')).toBeTruthy();
  });

  describe('Need N more XP line (fu-183)', () => {
    const need = () => fixture.nativeElement.querySelector('.xp-need') as HTMLElement | null;

    it('shows under a disabled Unlock Next', () => {
      mockPrestigeService.getPaths.and.returnValue([path({ tierIndex: 0, xpSpent: 0, xpToNext: 200 })] as any);
      mockPrestigeService.getAvailableXP.and.returnValue(50);
      fixture.detectChanges();
      expect((fixture.nativeElement.querySelector('.unlock-btn') as HTMLButtonElement).disabled).toBeTrue();
      expect(need()!.textContent).toContain('Need 150 more XP');
    });

    it('is absent when affordable', () => {
      mockPrestigeService.getPaths.and.returnValue([path({ tierIndex: 0, xpSpent: 0, xpToNext: 200 })] as any);
      mockPrestigeService.getAvailableXP.and.returnValue(500);
      fixture.detectChanges();
      expect(need()).toBeNull();
    });

    it('is absent when maxed', () => {
      mockPrestigeService.getPaths.and.returnValue([path({ tierIndex: 3, xpToNext: 0 })] as any);
      mockPrestigeService.getAvailableXP.and.returnValue(0);
      fixture.detectChanges();
      expect(need()).toBeNull();
    });

    it('shows under a disabled Unlock Tier on the open path, absent when affordable', () => {
      mockPrestigeService.getCurrentPath.and.returnValue(path({ tierIndex: 1, xpToNext: 200 }) as any);
      mockPrestigeService.getAvailableXP.and.returnValue(50);
      fixture.detectChanges();
      expect((fixture.nativeElement.querySelector('.unlock-tier-btn') as HTMLButtonElement).disabled).toBeTrue();
      expect(need()!.textContent).toContain('Need 150 more XP');
      mockPrestigeService.getAvailableXP.and.returnValue(500);
      fixture.detectChanges();
      expect(need()).toBeNull();
    });
  });

  it('redraws the Need N more XP line and tier button when prestige XP changes (OnPush stale check)', () => {
    mockPrestigeService.getPaths.and.returnValue([path({ tierIndex: 0, xpSpent: 0, xpToNext: 200 })] as any);
    mockPrestigeService.getAvailableXP.and.returnValue(50);
    const hostFixture = TestBed.createComponent(StaleCheckHostComponent);
    hostFixture.detectChanges();
    const need = () => hostFixture.nativeElement.querySelector('.xp-need') as HTMLElement | null;
    expect(need()!.textContent).toContain('Need 150 more XP');
    mockPrestigeService.getAvailableXP.and.returnValue(120);
    hostFixture.detectChanges();
    expect(need()!.textContent).toContain('Need 80 more XP');
    mockPrestigeService.getAvailableXP.and.returnValue(500);
    hostFixture.detectChanges();
    expect(need()).toBeNull();
    expect((hostFixture.nativeElement.querySelector('.unlock-btn') as HTMLButtonElement).disabled).toBeFalse();
  });

  it('opens the path after unlocking a tier so the option can be chosen', () => {
    const paths = [path({ tierIndex: 0, xpSpent: 0 })];
    mockPrestigeService.getPaths.and.callFake(() => paths as any);
    mockPrestigeService.spendXpOnPath.and.callFake(() => { paths[0].tierIndex = 1; return true as any; });
    component.unlockTier('a');
    expect(mockPrestigeService.selectPath).toHaveBeenCalledWith('a');
  });

  it('path respec needs a second click', () => {
    (mockPrestigeService as any).resetProgress = jasmine.createSpy('resetProgress');
    component.resetProgress();
    expect((mockPrestigeService as any).resetProgress).not.toHaveBeenCalled();
    expect(component.confirmPathRespec).toBeTrue();
    component.resetProgress();
    expect((mockPrestigeService as any).resetProgress).toHaveBeenCalledTimes(1);
  });

  it('paragon respec needs a second click', () => {
    (mockPrestigeService as any).respecParagon = jasmine.createSpy('respecParagon');
    component.respecParagon();
    expect((mockPrestigeService as any).respecParagon).not.toHaveBeenCalled();
    component.respecParagon();
    expect((mockPrestigeService as any).respecParagon).toHaveBeenCalledTimes(1);
  });

  it('shows spent XP and a spend-only intro, paragon collapsed by default', () => {
    mockPrestigeService.getPaths.and.returnValue([path({ xpSpent: 300 }), path({ xpSpent: 100 })] as any);
    fixture.detectChanges();
    expect(component.spentXP).toBe(400);
    expect(fixture.nativeElement.querySelector('[data-testid=intro]').textContent).toContain('spend-only');
    expect(fixture.nativeElement.querySelector('.paragon-stats')).toBeNull();
  });

  describe('keyboard on path cards', () => {
    const press = (el: Element, key: string) => {
      const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      fixture.detectChanges();
      return ev;
    };
    ['Enter', ' '].forEach(key => {
      const name = key === ' ' ? 'Space' : key;

      it(name + ' on the path card selects the path', () => {
        mockPrestigeService.getPaths.and.returnValue([path()] as any);
        fixture.detectChanges();
        const ev = press(fixture.nativeElement.querySelector('.path-select'), key);
        expect(mockPrestigeService.selectPath).toHaveBeenCalledWith('a');
        expect(ev.defaultPrevented).toBe(key === ' ');
      });

      it(name + ' keeps no button nested in any role=button element', () => {
        const p = path({ tiers: [[{ id: 'o1', name: 'O1', description: '' }, { id: 'o2', name: 'O2', description: '' }], [], []] });
        mockPrestigeService.getPaths.and.returnValue([p] as any);
        mockPrestigeService.getCurrentPath.and.returnValue(null as any);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelectorAll('.path-select').length).toBe(1);
        expect(fixture.nativeElement.querySelector('[role=button] button')).toBeNull();
        mockPrestigeService.getCurrentPath.and.returnValue(p as any);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelectorAll('.option').length).toBe(2);
        expect(fixture.nativeElement.querySelector('[role=button] button')).toBeNull();
      });

      it(name + ' on Unlock Next does not select the path and keeps the default action', () => {
        mockPrestigeService.getPaths.and.returnValue([path({ tierIndex: 0, xpSpent: 0 })] as any);
        mockPrestigeService.getAvailableXP.and.returnValue(1000);
        fixture.detectChanges();
        const btn = fixture.nativeElement.querySelector('.unlock-btn') as HTMLButtonElement;
        expect(btn.disabled).toBeFalse();
        const ev = press(btn, key);
        expect(ev.defaultPrevented).toBeFalse();
        expect(mockPrestigeService.selectPath).not.toHaveBeenCalled();
        btn.click();
        expect(mockPrestigeService.spendXpOnPath).toHaveBeenCalledWith('a');
      });
    });
  });

  describe('keyboard on option cards', () => {
    const press = (el: Element, key: string) => {
      const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      fixture.detectChanges();
      return ev;
    };
    const open = () => {
      const p = path({ tiers: [[{ id: 'o1', name: 'O1', description: '' }, { id: 'o2', name: 'O2', description: '' }], [], []] });
      mockPrestigeService.getPaths.and.returnValue([p] as any);
      mockPrestigeService.getCurrentPath.and.returnValue(p as any);
      fixture.detectChanges();
      return Array.from(fixture.nativeElement.querySelectorAll('.option')) as HTMLElement[];
    };

    it('renders each option card as a focusable button', () => {
      const cards = open();
      expect(cards.length).toBe(2);
      cards.forEach(c => {
        expect(c.getAttribute('role')).toBe('button');
        expect(c.tabIndex).toBe(0);
      });
    });

    [['Enter', 'Enter'], [' ', 'Space']].forEach(([key, name]) => {
      it(name + ' on each option card chooses it, same as a click', () => {
        const cards = open();
        cards[0].click();
        expect(mockPrestigeService.chooseOption.calls.allArgs()).toEqual([['a', 0, 'o1']]);
        mockPrestigeService.chooseOption.calls.reset();
        press(cards[0], key);
        press(cards[1], key);
        expect(mockPrestigeService.chooseOption.calls.allArgs()).toEqual([['a', 0, 'o1'], ['a', 0, 'o2']]);
      });

      it(name + ' fires once per key press and only Space is default-prevented', () => {
        const cards = open();
        const ev = press(cards[0], key);
        expect(mockPrestigeService.chooseOption).toHaveBeenCalledTimes(1);
        expect(ev.defaultPrevented).toBe(key === ' ');
      });
    });

    describe('locked tier', () => {
      const openLocked = () => {
        const opts = [{ id: 'o1', name: 'O1', description: '' }];
        const p = path({ tierIndex: 1, selectedOptions: [undefined, undefined], tiers: [opts, [{ id: 'p1', name: 'P1', description: '' }], []] });
        mockPrestigeService.getPaths.and.returnValue([p] as any);
        mockPrestigeService.getCurrentPath.and.returnValue(p as any);
        fixture.detectChanges();
        return Array.from(fixture.nativeElement.querySelectorAll('.option')) as HTMLElement[];
      };

      it('sets aria-disabled true on locked cards and not true on unlocked cards', () => {
        const [unlocked, locked] = openLocked();
        expect(locked.getAttribute('aria-disabled')).toBe('true');
        expect(unlocked.getAttribute('aria-disabled')).not.toBe('true');
      });

      it('click does not choose a locked option', () => {
        const [, locked] = openLocked();
        locked.click();
        expect(mockPrestigeService.chooseOption).not.toHaveBeenCalled();
      });

      [['Enter', 'Enter'], [' ', 'Space']].forEach(([key, name]) => {
        it(name + ' does not choose a locked option', () => {
          const [, locked] = openLocked();
          press(locked, key);
          expect(mockPrestigeService.chooseOption).not.toHaveBeenCalled();
        });
      });
    });

    it('other keys do nothing', () => {
      const cards = open();
      ['a', 'Tab', 'Escape', 'ArrowDown', 'Shift'].forEach(k => {
        const ev = press(cards[0], k);
        expect(ev.defaultPrevented).toBeFalse();
      });
      expect(mockPrestigeService.chooseOption).not.toHaveBeenCalled();
    });
  });

  describe('option hint text (fu-214)', () => {
    const hints = (selected: any[]) => {
      const p = path({ tierIndex: 1, selectedOptions: selected, tiers: [[{ id: 'o1', name: 'O1', description: '' }, { id: 'o2', name: 'O2', description: '' }], [], []] });
      mockPrestigeService.getPaths.and.returnValue([p] as any);
      mockPrestigeService.getCurrentPath.and.returnValue(p as any);
      fixture.detectChanges();
      return Array.from(fixture.nativeElement.querySelectorAll('.option .option-state') as NodeListOf<HTMLElement>).map(e => e.textContent!.replace(/\s+/g, ' ').trim());
    };

    it('says "Click to choose" on every option while none is chosen', () => {
      expect(hints([undefined])).toEqual(['Click to choose', 'Click to choose']);
    });

    it('says "Active" on the chosen option and "Not active. Click to switch" on the other', () => {
      expect(hints(['o1'])).toEqual(['✓ Active', 'Not active. Click to switch']);
    });
  });
});
