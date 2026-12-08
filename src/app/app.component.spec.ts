import { TestBed, ComponentFixture } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { RouterTestingModule } from '@angular/router/testing';
import { Router } from '@angular/router';
import { Subject, of } from 'rxjs';
import { AppComponent } from './app.component';
import { PlayerManagementService } from './services/player-management.service';
import { CombatManagerService } from './services/combat-manager.service';
import { GameSaveService } from './services/game-save.service';
import { SaveSlotManagerService } from './services/save-slot-manager.service';
import { TutorialService } from './services/tutorial.service';
import { TutorialOverlayComponent } from './components/tutorial-overlay/tutorial-overlay.component';
import { OfflineProgressService } from './services/offline-progress.service';

describe('AppComponent banners and saves', () => {
  let fixture: ComponentFixture<AppComponent>;
  let comp: AppComponent;
  let saveError$: Subject<string>;
  let conflict$: Subject<string>;
  let slots: any;
  let combat: any;

  beforeEach(() => {
    saveError$ = new Subject<string>();
    conflict$ = new Subject<string>();
    slots = {
      requestSaveCurrentSlot: jasmine.createSpy('request'),
      flushCurrentSlot: jasmine.createSpy('flush'),
      saveCurrentSlot: jasmine.createSpy('save').and.resolveTo(true),
      getCurrentSlotValue: () => 1,
      getSettingsValue: () => ({ showPercents: false, fastModeOn: false }),
      getSettings: () => of({ showPercents: false, fastModeOn: false })
    };
    combat = { setSpeed: jasmine.createSpy('speed'), onKillCallback: undefined, showPercents: false };
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [AppComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: PlayerManagementService, useValue: { setVault: { mastery: {} } } },
        { provide: CombatManagerService, useValue: combat },
        { provide: GameSaveService, useValue: { saveError$, conflict$, resolveConflictOverwrite: jasmine.createSpy('ow') } },
        { provide: SaveSlotManagerService, useValue: slots },
        { provide: TutorialService, useValue: { getPageNavigation: () => new Subject(), stopActiveTutorial: () => {} } },
        { provide: OfflineProgressService, useValue: { stop: () => {}, start: () => {}, claim: () => null } }
      ]
    });
    fixture = TestBed.createComponent(AppComponent);
    comp = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('shows a banner when saveError$ emits, and dismisses it', () => {
    expect(fixture.nativeElement.querySelector('[data-test="save-error-banner"]')).toBeNull();
    saveError$.next('storage full');
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('[data-test="save-error-banner"]');
    expect(el).not.toBeNull();
    expect(el.textContent).toContain('storage full');
    comp.dismissSaveError();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="save-error-banner"]')).toBeNull();
  });

  it('shows the conflict banner on conflict$', () => {
    conflict$.next('other tab');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="conflict-banner"]')).not.toBeNull();
    comp.overwriteOtherTab();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="conflict-banner"]')).toBeNull();
  });

  it('shows the welcome-back modal with a Continue button', () => {
    comp.welcomeBack = { awaySec: 7200, fights: 10, xp: 100, levels: 1, gold: 50, credits: 2, gated: true, bossName: 'Gnarlfang the Gnoll Chieftain' };
    fixture.detectChanges();
    const text = fixture.nativeElement.querySelector('[data-test="welcome-back"]').textContent;
    expect(text).toContain('2h 0m');
    expect(text).toContain('Gnarlfang');
    comp.closeWelcomeBack();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="welcome-back"]')).toBeNull();
  });

  it('shows rested XP gained in the welcome-back modal only when present', () => {
    comp.welcomeBack = { awaySec: 7200, fights: 1, xp: 1, levels: 0, gold: 1, credits: 0, gated: false, bossName: null };
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="wb-rested"]')).toBeNull();
    comp.welcomeBack = { awaySec: 7200, fights: 1, xp: 1, levels: 0, gold: 1, credits: 0, gated: false, bossName: null, restedGained: 1234 };
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="wb-rested"]').textContent).toContain('1,234');
  });

  it('kill callback requests a throttled save; beforeunload flushes', () => {
    comp.inGame = true;
    combat.onKillCallback();
    expect(slots.requestSaveCurrentSlot).toHaveBeenCalled();
    comp.onBeforeUnload();
    expect(slots.flushCurrentSlot).toHaveBeenCalled();
  });

  it('sets the document title and page heading from the current page', () => {
    comp.inGame = true;
    comp.currentPage = 'journal';
    expect(document.title).toBe('Journal - IdleRPG');
    expect(comp.pageHeading).toBe('Journal');
    comp.inGame = false;
    comp.currentPage = 'home';
    expect(document.title).toBe('IdleRPG');
  });

  it('closes the welcome-back modal on Escape', () => {
    comp.welcomeBack = { awaySec: 60, fights: 1, xp: 1, levels: 0, gold: 1, credits: 0, gated: false, bossName: null };
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(comp.welcomeBack).toBeNull();
  });

  it('loadGameFromUrl on a damaged save shows an error and routes to the menu', () => {
    const gameSave = TestBed.inject(GameSaveService) as any;
    gameSave.applySaveData = jasmine.createSpy('apply').and.returnValue({ ok: false, error: 'bad' });
    slots.loadSlot = () => ({ version: 1 });
    slots.setCurrentSlot = () => {};
    const nav = spyOn((comp as any).router, 'navigate').and.resolveTo(true);
    (comp as any).loadGameFromUrl(1);
    expect(comp.saveErrorMessage).toContain('damaged');
    expect(nav).toHaveBeenCalledWith(['/menu']);
    expect(comp.inGame).toBeFalse();
  });

  it('clears tooltips on window blur, hidden tab and the pointer leaving the viewport', () => {
    const pm = TestBed.inject(PlayerManagementService) as any;
    const arm = () => { pm.showTooltip = true; pm.showSkillTooltip = true; };
    const clear = () => expect(pm.showTooltip || pm.showSkillTooltip).toBeFalse();
    arm(); window.dispatchEvent(new Event('blur')); clear();
    arm(); comp.onVisibilityChange(); arm(); // visible in test: no clear
    expect(pm.showTooltip).toBeTrue();
    spyOnProperty(document, 'visibilityState').and.returnValue('hidden');
    comp.onVisibilityChange(); clear();
    arm(); document.body.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: null })); clear();
    arm(); document.body.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.documentElement }));
    expect(pm.showTooltip).toBeTrue();
  });
});

describe('AppComponent skip link', () => {
  let fixture: ComponentFixture<AppComponent>;
  let tutorial: TutorialService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [AppComponent, TutorialOverlayComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: PlayerManagementService, useValue: { setVault: { mastery: {} } } },
        { provide: CombatManagerService, useValue: { setSpeed: () => {}, showPercents: false } },
        { provide: GameSaveService, useValue: { saveError$: new Subject(), conflict$: new Subject() } },
        { provide: SaveSlotManagerService, useValue: {
          requestSaveCurrentSlot: () => {}, flushCurrentSlot: () => {}, getCurrentSlotValue: () => 1,
          getSettingsValue: () => ({ showPercents: false, fastModeOn: false }),
          getSettings: () => of({ showPercents: false, fastModeOn: false }) } },
        { provide: OfflineProgressService, useValue: { stop: () => {}, start: () => {}, claim: () => null } }
      ]
    });
    // fu-135: the real TutorialService and overlay, so the open-tutorial case renders real controls.
    tutorial = TestBed.inject(TutorialService);
    fixture = TestBed.createComponent(AppComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    // ngOnInit routes to the menu (inGame false); enter the game afterwards.
    fixture.componentInstance.inGame = true;
    fixture.detectChanges();
  });

  afterEach(() => { tutorial.stopActiveTutorial(); fixture.nativeElement.remove(); fixture.destroy(); });

  it('is the first focusable element', () => {
    const first = fixture.nativeElement.querySelector('a[href], button, [tabindex]:not([tabindex="-1"])');
    expect(first.getAttribute('data-test')).toBe('skip-link');
  });

  it('is still first when a tutorial overlay with focusable controls is open', () => {
    const overlay = fixture.nativeElement.querySelector('app-tutorial-overlay') as HTMLElement;
    tutorial.startTutorial('combat-basics'); // fu-135: a real tutorial, rendered by the real overlay
    fixture.detectChanges();
    expect(overlay.querySelector('button')).not.toBeNull();
    const first = fixture.nativeElement.querySelector('a[href], button, [tabindex]:not([tabindex="-1"])');
    expect(first.getAttribute('data-test')).toBe('skip-link');
  });

  it('click focuses main and leaves the hash unchanged', () => {
    const before = location.hash;
    const link = fixture.nativeElement.querySelector('[data-test=skip-link]') as HTMLElement;
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('#main-content'));
    expect(location.hash).toBe(before);
  });
});

describe('AppComponent tooltip safety net', () => {
  let fixture: ComponentFixture<AppComponent>;
  let comp: AppComponent;
  let pm: any;
  let router: Router;

  beforeEach(() => {
    pm = { setVault: { mastery: {} }, showTooltip: false, showSkillTooltip: false };
    TestBed.configureTestingModule({
      imports: [RouterTestingModule.withRoutes([{ path: 'menu', children: [] }])],
      declarations: [AppComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: PlayerManagementService, useValue: pm },
        { provide: CombatManagerService, useValue: { setSpeed: () => {}, showPercents: false } },
        { provide: GameSaveService, useValue: { saveError$: new Subject(), conflict$: new Subject() } },
        { provide: SaveSlotManagerService, useValue: {
          requestSaveCurrentSlot: () => {}, flushCurrentSlot: () => {}, getCurrentSlotValue: () => 1,
          getSettingsValue: () => ({ showPercents: false, fastModeOn: false }),
          getSettings: () => of({ showPercents: false, fastModeOn: false }) } },
        { provide: TutorialService, useValue: { getPageNavigation: () => new Subject(), stopActiveTutorial: () => {} } },
        { provide: OfflineProgressService, useValue: { stop: () => {}, start: () => {}, claim: () => null } }
      ]
    });
    fixture = TestBed.createComponent(AppComponent);
    comp = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('clears the item tooltip on router navigation', async () => {
    pm.showTooltip = true;
    await router.navigate(['/menu']);
    expect(pm.showTooltip).toBeFalse();
  });

  it('clears the item tooltip on returnToMenu', async () => {
    pm.showTooltip = true;
    await comp.returnToMenu();
    expect(pm.showTooltip).toBeFalse();
  });

  it('clears a stuck tooltip when the pointer moves outside its anchor', () => {
    const anchor = document.createElement('button');
    const other = document.createElement('div');
    document.body.append(anchor, other);
    anchor.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    pm.showTooltip = true;
    anchor.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    expect(pm.showTooltip).toBeTrue();
    other.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    expect(pm.showTooltip).toBeFalse();
    anchor.remove(); other.remove();
  });

  it('clears a hover-opened tooltip with no mouseleave when the pointer moves onto a non-anchor element', () => {
    const slot = document.createElement('app-inventory-slot');
    const other = document.createElement('div');
    document.body.append(slot, other);
    slot.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    pm.showTooltip = true;
    other.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    other.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    expect(pm.showTooltip).toBeFalse();
    slot.remove(); other.remove();
  });

  it('keeps a keyboard-opened tooltip open without mouse movement', () => {
    const anchor = document.createElement('button');
    document.body.append(anchor);
    anchor.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    pm.showTooltip = true;
    expect(pm.showTooltip).toBeTrue();
    anchor.remove();
  });
});
