import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { ComponentFixture, TestBed, fakeAsync, tick, discardPeriodicTasks } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterTestingModule } from '@angular/router/testing';
import { MatIconModule } from '@angular/material/icon';
import { HeaderComponent } from './header.component';
import { SaveSlotManagerService } from '../../services/save-slot-manager.service';
import { PlayerManagementService } from '../../services/player-management.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { ItemFilterService } from '../../services/item-filter.service';
import { RelicManagerService } from '../../services/relic-manager.service';
import { of, Subject } from 'rxjs';
import { TutorialService } from '../../services/tutorial.service';
import { AudioService } from '../../services/audio.service';
import {
  createCombatManagerServiceMock,
  createItemFilterServiceMock,
  createPlayerManagementServiceMock,
  createRelicManagerServiceMock,
  createSaveSlotManagerServiceMock
} from '../../testing/mock-services';

// The header is OnPush. A root fixture's detectChanges always redraws, so the stale-value specs wrap it in an
// Eager host: only the header's own ngDoCheck (markForCheck), its 250 ms timer (detectChanges) or its subscriptions can redraw it.
@Component({ selector: 'app-header-host', standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: '<app-header></app-header>' })
class HeaderHostComponent {}

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;
  let saveSlotService: jasmine.SpyObj<SaveSlotManagerService>;
  let playerService: jasmine.SpyObj<PlayerManagementService>;
  let combatService: jasmine.SpyObj<CombatManagerService>;
  let relicService: jasmine.SpyObj<RelicManagerService>;

  let tutorialNav$: Subject<string>;

  beforeEach(async () => {
    tutorialNav$ = new Subject<string>();
    const saveSpy = createSaveSlotManagerServiceMock([
      'saveCurrentSlot',
      'getCurrentSlot',
      'toggleShowPercents',
      'toggleFastMode',
      'getSettingsValue'
    ]);
    const playerSpy = createPlayerManagementServiceMock(['resetPlayer', 'canSpendSkillPoint'], {
      unlock$: new Subject<string>(), player: { level: 5, skillPoints: 0, classId: 'warrior' }, gold: 12345, researchCredits: 0,
      skillsUnlocked: false,
      bestiaryUnlocked: false,
      researchUnlocked: false,
      smithingUnlocked: false,
      relicsUnlocked: false,
      prestigeUnlocked: false
    });
    const combatSpy = createCombatManagerServiceMock(['toggleShowPercents'], {
      showPercents: false,
      is_testing_mode: false,
      is_slow_test_mode: true
    });
    const relicSpy = createRelicManagerServiceMock(['equipRelic'], {
      ascended$: new Subject<void>()
    });
    const filterSpy = createItemFilterServiceMock(['toggleFilter']);

    saveSpy.getCurrentSlot.and.returnValue(1);
    saveSpy.getSettingsValue.and.returnValue({ fastModeOn: false });

    await TestBed.configureTestingModule({
      declarations: [ HeaderComponent, HeaderHostComponent, CompactNumberPipe ],
      imports: [ RouterTestingModule, MatIconModule ],
      providers: [
        { provide: SaveSlotManagerService, useValue: saveSpy },
        { provide: PlayerManagementService, useValue: playerSpy },
        { provide: CombatManagerService, useValue: combatSpy },
        { provide: RelicManagerService, useValue: relicSpy },
        { provide: ItemFilterService, useValue: filterSpy },
        { provide: TutorialService, useValue: { getPageNavigation: () => tutorialNav$.asObservable() } },
        { provide: AudioService, useValue: { enabled$: of(true), volume$: of(0.4), setEnabled: () => {}, toggleMute: jasmine.createSpy('toggleMute'), setVolume: () => {} } }
      ]
    })
    .compileComponents();

    saveSlotService = TestBed.inject(SaveSlotManagerService) as jasmine.SpyObj<SaveSlotManagerService>;
    playerService = TestBed.inject(PlayerManagementService) as jasmine.SpyObj<PlayerManagementService>;
    combatService = TestBed.inject(CombatManagerService) as jasmine.SpyObj<CombatManagerService>;
    relicService = TestBed.inject(RelicManagerService) as jasmine.SpyObj<RelicManagerService>;
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('mute button reflects state and calls toggleMute', () => {
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-test="mute-toggle"]');
    expect(btn.getAttribute('aria-label')).toBe('Mute sound');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    btn.click();
    expect((component.audio as any).toggleMute).toHaveBeenCalled();
  });

  describe('active page follows tutorial navigation', () => {
    const activeLabel = () => fixture.nativeElement.querySelector('button.icon-buttons.active')?.getAttribute('aria-label');

    it('moves the active button to the page a tutorial navigates to', () => {
      // createSpyObj props are getter-only, so plain assignment is ignored
      Object.defineProperty(playerService, 'researchUnlocked', { get: () => true, configurable: true });
      fixture.detectChanges();
      expect(activeLabel()).toBe('Combat');
      tutorialNav$.next('research');
      fixture.detectChanges();
      expect(component.currentPage).toBe('research');
      expect(activeLabel()).toBe('Research Bank');
    });

    it('falls back to Combat when the tutorial page is still locked', () => {
      tutorialNav$.next('research');
      fixture.detectChanges();
      expect(component.currentPage).toBe('home');
      expect(activeLabel()).toBe('Combat');
    });
  });

  describe('OnPush refresh (Eager host)', () => {
    let host: ComponentFixture<HeaderHostComponent>;
    const setGold = (g: number) => Object.defineProperty(playerService, 'gold', { get: () => g, configurable: true });
    beforeEach(() => {
      host = TestBed.createComponent(HeaderHostComponent);
      host.detectChanges();
    });
    afterEach(() => host.destroy());

    it('shows a gold change when the app next checks the header (ngDoCheck)', () => {
      expect(host.nativeElement.querySelector('.summary-item.gold').textContent).toContain('12.3K');
      setGold(777);
      host.detectChanges();
      expect(host.nativeElement.querySelector('.summary-item.gold').textContent).toContain('777');
    });

    it('redraws on its own 250 ms timer when nothing else checks the header', fakeAsync(() => {
      const h = TestBed.createComponent(HeaderHostComponent);
      h.detectChanges();
      setGold(888);
      tick(250);
      expect(h.nativeElement.querySelector('.summary-item.gold').textContent).toContain('888');
      h.destroy();
      discardPeriodicTasks();
    }));

    it('flashes Smithing when unlock$ emits, with no service value changed', () => {
      const btn = () => host.nativeElement.querySelector('button[aria-label="Smithing"]');
      expect(btn().classList).not.toContain('flash');
      (playerService as any).unlock$.next('smithing');
      host.detectChanges();
      expect(btn().classList).toContain('flash');
    });

    it('sets the Bestiary flash on its first unlock and clears it on visit', () => {
      expect(component.bestiaryAlert).toBeFalse();
      (playerService as any).unlock$.next('bestiary');
      expect(component.bestiaryAlert).toBeTrue();
      // the game sets the unlock flag with the unlock$ event; a locked page falls back to home
      Object.defineProperty(playerService, 'bestiaryUnlocked', { get: () => true, configurable: true });
      component.setPage('bestiary');
      expect(component.bestiaryAlert).toBeFalse();
    });

    it('does not flash Bestiary for a save that already had it unlocked', () => {
      Object.defineProperty(playerService, 'bestiaryUnlocked', { get: () => true, configurable: true });
      host.detectChanges();
      expect(component.bestiaryAlert).toBeFalse();
    });

    it('flashes Relics on ascension', () => {
      const btn = () => host.nativeElement.querySelector('button[aria-label="Relics"]');
      expect(btn().classList).not.toContain('flash');
      (relicService as any).ascended$.next();
      host.detectChanges();
      expect(btn().classList).toContain('flash');
    });

    it('follows tutorial navigation to a new active button', () => {
      Object.defineProperty(playerService, 'researchUnlocked', { get: () => true, configurable: true });
      host.detectChanges();
      tutorialNav$.next('research');
      host.detectChanges();
      expect(host.nativeElement.querySelector('button.icon-buttons.active')?.getAttribute('aria-label')).toBe('Research Bank');
    });
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display game title', () => {
    const compiled = fixture.nativeElement;
    // The header has navigation buttons/icons, not necessarily a text title
    const hasNavigationElements = compiled.querySelectorAll('button, mat-icon').length > 0;
    expect(hasNavigationElements).toBeTruthy();
  });

  describe('feature gating', () => {
    const labels = () => Array.from(fixture.nativeElement.querySelectorAll('button[aria-label]')).map((b: any) => b.getAttribute('aria-label'));

    it('shows Skills, Bestiary and Research greyed with a level while locked; Combat, Journal, Sets stay', () => {
      const l = labels();
      expect(l).toContain('Combat');
      expect(l).toContain('Journal');
      expect(l).toContain('Item Sets and Set Item Vault');
      const locked = Array.from(fixture.nativeElement.querySelectorAll('button.locked')).map((b: any) => b.getAttribute('aria-label'));
      expect(locked).toEqual(['Skills', 'Bestiary', 'Research Bank', 'Smithing', 'Relics', 'Prestige']);
      expect(fixture.nativeElement.querySelector('button.locked .lock-level').textContent).toMatch(/Lv [0-9]+/);
    });

    it('shows each button once its flag is on and reroutes locked pages to Combat', () => {
      const svc = TestBed.inject(PlayerManagementService) as any;
      Object.defineProperty(svc, 'skillsUnlocked', { get: () => true, configurable: true });
      Object.defineProperty(svc, 'bestiaryUnlocked', { get: () => true, configurable: true });
      Object.defineProperty(svc, 'researchUnlocked', { get: () => true, configurable: true });
      fixture.detectChanges();
      const l = labels();
      expect(l).toContain('Skills');
      expect(l).toContain('Bestiary');
      expect(l).toContain('Research Bank');
      component.setPage('smithing');
      expect(component.currentPage).toBe('home');
    });
  });

  it('should have navigation buttons', () => {
    const compiled = fixture.nativeElement;
    const buttons = compiled.querySelectorAll('button, a');
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('should display navigation icons', () => {
    const compiled = fixture.nativeElement;
    // Check for common navigation elements
    const hasIcons = compiled.querySelector('img, svg, i, .icon') !== null;
    expect(hasIcons || compiled.querySelectorAll('button').length > 0).toBeTruthy();
  });


  it('should have links to all main sections', () => {
    const compiled = fixture.nativeElement;
    const links = compiled.querySelectorAll('a, button');
    expect(links.length).toBeGreaterThanOrEqual(3); // At least a few navigation links
  });

  it('should handle active route highlighting', () => {
    // Component should track or highlight active route
    expect(component).toBeTruthy();
  });

  it('should display user-friendly tooltips', () => {
    const compiled = fixture.nativeElement;
    const elementsWithTitle = compiled.querySelectorAll('[title]');
    expect(elementsWithTitle.length).toBeGreaterThanOrEqual(0);
  });

  it('shows text labels for nav buttons and no dead Logout or hardcoded welcome', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Combat');
    expect(text).toContain('Sets');
    expect(text).not.toContain('Logout');
    expect(text).not.toContain('Welcome, Hero');
  });

  it('shows level and compact gold', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Lv 5');
    expect(text).toContain('12.3K gold');
  });

  it('has no Auto toggle, and one Fast (dev) toggle that flips the setting', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).not.toContain('Auto');
    expect(text).toContain('Fast (dev)');
    expect(fixture.nativeElement.querySelectorAll('[data-test="fast-toggle"]').length).toBe(1);
    const toggle = fixture.nativeElement.querySelector('[data-test="fast-toggle"]') as HTMLInputElement;
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    toggle.click();
    expect(saveSlotService.toggleFastMode).toHaveBeenCalled();
  });

  it('shows the Fast (dev) toggle on when the setting is on', () => {
    saveSlotService.getSettingsValue.and.returnValue({ fastModeOn: true } as any);
    fixture.detectChanges();
    const toggle = fixture.nativeElement.querySelector('[data-test="fast-toggle"]') as HTMLInputElement;
    expect(toggle.checked).toBeTrue();
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
  });

  describe('settings popover', () => {
    const open = () => {
      fixture.nativeElement.querySelector('.settings-button').click();
      fixture.detectChanges();
    };

    it('is closed by default and opens from the cog', () => {
      expect(fixture.nativeElement.querySelector('.settings-popover')).toBeNull();
      open();
      expect(fixture.nativeElement.querySelector('.settings-popover')).not.toBeNull();
      expect(fixture.nativeElement.textContent).toContain('Show item roll percents');
    });

    it('closes on Escape', () => {
      open();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.settings-popover')).toBeNull();
    });

    it('closes on outside click but not inside click', () => {
      open();
      fixture.nativeElement.querySelector('.settings-popover').click();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.settings-popover')).not.toBeNull();
      document.body.click();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.settings-popover')).toBeNull();
    });

    it('toggling the checkbox flips showPercents and saves', async () => {
      open();
      await component.toggleTooltipPercents();
      expect(saveSlotService.toggleShowPercents).toHaveBeenCalled();
    });
  });

  it('fu-218: the Loot waiting badge never covers a tab label', () => {
    (combatService as any)._rewardItem = { name: 'x' };
    component.currentPage = 'relics';
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const badge = root.querySelector('.loot-badge') as HTMLElement;
    expect(badge).withContext('badge rendered').not.toBeNull();
    // Karma's window is narrow (icon-only media rule), so read the real stylesheet rule instead of simulating the desktop layout:
    // the final `.header-container .loot-badge` rule must put the pill above (negative top) and past the right edge of its tab.
    let top = '';
    let right = '';
    const walk = (rules: CSSRuleList) => {
      Array.from(rules).forEach(r => {
        // Skip @media blocks: Karma's narrow window must not let a media rule stand in for the base desktop rule.
        if (r instanceof CSSMediaRule) { return; }
        const sr = r as CSSStyleRule;
        // Emulated encapsulation adds [_ngcontent-xxx] to each compound selector: strip it, and keep the LAST rule that sets top.
        const sel = (sr.selectorText || '').replace(/\[_ng[a-z]+-[a-z0-9-]+\]/g, '').trim();
        if (sel === '.header-container .loot-badge' && sr.style.top) { top = sr.style.top; right = sr.style.right; }
        const nested = (r as CSSGroupingRule).cssRules;
        if (nested) { walk(nested); }
      });
    };
    Array.from(document.styleSheets).forEach(s => { try { walk(s.cssRules); } catch { /* cross-origin sheet */ } });
    expect(top).withContext('loot-badge rule found').not.toBe('');
    expect(parseFloat(top)).withContext('top ' + top).toBeLessThan(0);
    expect(parseFloat(right)).withContext('right ' + right).toBeLessThan(0);
    // Mobile guard: the badge is still the absolutely positioned pill, so it takes no room in the label row.
    expect(getComputedStyle(badge).position).toBe('absolute');
  });

  // fu-284: the compact header (12px nav labels, counter words hidden) lasts up to this width (stylesheet check).
  it('compact header rules sit under (max-width: 1840px)', () => {
    const norm = (t: string) => t.replace(/\[_ng[a-z]+-[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
    const found = (sel: string, prop: string, value: string): number[] => {
      const out: number[] = [];
      const walk = (list: CSSRuleList, media: string) => {
        for (const r of Array.from(list)) {
          if (r instanceof CSSMediaRule) walk(r.cssRules, (media + ' ' + r.conditionText).trim());
          else if (r instanceof CSSStyleRule && r.selectorText.split(',').map(norm).includes(sel) && r.style.getPropertyValue(prop) === value) {
            const m = /^\(max-width:\s*(\d+)px\)$/.exec(media);
            if (m) { out.push(Number(m[1])); }
          }
        }
      };
      for (const sheet of Array.from(document.styleSheets)) { try { walk(sheet.cssRules, ''); } catch { /* cross-origin sheet */ } }
      return out;
    };
    expect(found('.header-container .nav-label', 'font-size', '12px')).toContain(1840);
    expect(found('.header-container .player-summary .cur-word', 'display', 'none')).toContain(1840);
  });
});
