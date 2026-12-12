import { Component, OnInit, OnDestroy, HostListener, ViewChild, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck } from '@angular/core';
import { devLog } from './services/dev-log';
import { HeaderComponent } from './components/header/header.component';
import { Router, NavigationEnd, NavigationStart } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { Item } from "./models/item.model";
import { PlayerManagementService } from "./services/player-management.service";
import { Skill } from "./models/skill.model";
import { CombatManagerService } from "./services/combat-manager.service";
import { GameSaveService } from "./services/game-save.service";
import { SaveSlotManagerService } from "./services/save-slot-manager.service";
import { ClassId } from "./engine/abilities";
import { TutorialService } from "./services/tutorial.service";
import { filter, takeUntil } from 'rxjs/operators';
import { Subject, interval, Subscription } from 'rxjs';
import { environment } from '../environments/environment';
import { OfflineProgressService, WelcomeBackSummary } from './services/offline-progress.service';
import { SetMasteryService } from './services/set-mastery.service';
import { LAZY_PAGES } from './lazy/lazy-pages';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class AppComponent implements OnInit, OnDestroy, DoCheck {
  title = 'IdleRPG';
  private _currentPage = 'home';
  get currentPage(): string { return this._currentPage; }
  set currentPage(page: string) {
    this._currentPage = page;
    this.documentTitle.setTitle(this.inGame ? `${AppComponent.PAGE_NAMES[page] ?? 'Game'} - IdleRPG` : 'IdleRPG');
  }
  static readonly PAGE_NAMES: Record<string, string> = {
    home: 'Combat', skills: 'Skills', bestiary: 'Bestiary', sets: 'Item Sets', research: 'Research Bank',
    loadouts: 'Loadouts', smithing: 'Smithing', relics: 'Relics', journal: 'Journal', prestige: 'Prestige'
  };
  /** Visually hidden h1 so every page has one heading (page components keep their own h2s). */
  get pageHeading(): string { return AppComponent.PAGE_NAMES[this._currentPage] ?? 'Game'; }
  inGame: boolean = false;
  showDevPage: boolean = false;
  mouseX: number = 0;
  mouseY: number = 0;

  private destroy$ = new Subject<void>();
  private autoSaveInterval?: any;

  /** Non-blocking banners. */
  saveErrorMessage: string | null = null;
  conflictActive = false;
  /** Set when the player returns after being away; shown in the Welcome back modal. */
  welcomeBack: WelcomeBackSummary | null = null;
  @ViewChild(HeaderComponent) header?: HeaderComponent;
  readonly showDevTools = !environment.production;

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
    // A missed mouseleave must never leave the item tooltip following the mouse.
    const t = event.target as Node | null;
    // No anchor while the tooltip is shown counts as outside (keyboard-opened ones always have one).
    if (this.playerManagerService.showTooltip && !(this.tooltipAnchor && t && this.tooltipAnchor.contains(t))) {
      this.clearTooltips();
    }
  }

  /** Element that opened the global item tooltip (focused or hovered slot). */
  private tooltipAnchor: Element | null = null;

  @HostListener('document:mouseover', ['$event'])
  onMouseOver(event: MouseEvent): void {
    const t = event.target as Element | null;
    // Only a slot can open the tooltip, so only entering one changes the anchor (never reset on other elements).
    const slot = t && typeof t.closest === 'function' ? t.closest('app-inventory-slot, [tabindex]') : null;
    if (slot) this.tooltipAnchor = slot;
  }

  // One tooltip owner: clear item and skill tooltips on scroll, popover open and pointer leaving the page.
  clearTooltips = (): void => {
    this.tooltipAnchor = null;
    this.playerManagerService.showTooltip = false;
    this.playerManagerService.showSkillTooltip = false;
  };

  @HostListener('document:mouseleave')
  onDocumentLeave(): void { this.clearTooltips(); }

  /** Pointer leaving the viewport: mouseleave on document is unreliable, so also catch mouseout with no relatedTarget. */
  @HostListener('document:mouseout', ['$event'])
  onDocumentOut(event: MouseEvent): void { if (!event.relatedTarget) this.clearTooltips(); }

  @HostListener('window:blur')
  onWindowBlur(): void { this.clearTooltips(); }

  @HostListener('document:visibilitychange')
  onVisibilityChange(): void { if (document.visibilityState === 'hidden') this.clearTooltips(); }

  /** Keyboard focus places the tooltip beside the focused element, not at the last mouse position. */
  @HostListener('document:focusin', ['$event'])
  onFocusIn(event: FocusEvent): void {
    const el = event.target as HTMLElement | null;
    if (!el || typeof el.getBoundingClientRect !== 'function') return;
    const rect = el.getBoundingClientRect();
    this.mouseX = rect.right;
    this.mouseY = rect.top;
    this.tooltipAnchor = el;
  }

  get showPercents(): boolean {
    return this.saveSlotManager.getSettingsValue().showPercents;
  }

  get hoverItem(): Item {
    return this.playerManagerService._hoverItem;
  }

  get hoverSkill(): Skill {
    return this.playerManagerService._hoverSkill;
  }

  get showTooltip(): boolean {
    return this.playerManagerService.showTooltip;
  }

  get showSkillTooltip(): boolean {
    return this.playerManagerService.showSkillTooltip;
  }

  /** Open a page from inside the game (keeps the header highlight in step). */
  goToPage(page: string): void {
    if (this.header) this.header.setPage(page);
    else void this.changePage(page);
  }

  async changePage(page: string): Promise<void> {
    const p = this.playerManagerService;
    const locked = (page === 'skills' && !p.skillsUnlocked) || (page === 'bestiary' && !p.bestiaryUnlocked) ||
      (page === 'research' && !p.researchUnlocked) || (page === 'smithing' && !p.smithingUnlocked) ||
      (page === 'relics' && !p.relicsUnlocked) || (page === 'prestige' && !p.prestigeUnlocked);
    if (locked) page = 'home';
    const wasOnCombatPage = this.currentPage === 'home';
    this.currentPage = page;
    // Combat keeps running on every page (no pause, no restart, no heal).
    void wasOnCombatPage;

    // Throttled save on page change
    if (this.inGame) {
      this.saveSlotManager.requestSaveCurrentSlot();
    }
  }

  async returnToMenu(): Promise<void> {
    // Save current game and wait for it to complete
    this.offlineProgress.stop();
    this.saveSlotManager.flushCurrentSlot();

    this.clearTooltips();
    // Navigate to menu (will trigger route change and set inGame = false)
    await this.router.navigate(['/menu']);
  }

  constructor(
    private playerManagerService: PlayerManagementService,
    private combatManagerService: CombatManagerService,
    private gameSaveService: GameSaveService,
    private saveSlotManager: SaveSlotManagerService,
    private router: Router,
    private documentTitle: Title,
    private tutorialService: TutorialService,
    private offlineProgress: OfflineProgressService,
    // Created at start so set mastery accrues on every kill, not only while the Sets page is open.
    private setMastery: SetMasteryService,
    private cdr: ChangeDetectorRef
  ) {
  }

  private refreshSub?: Subscription;
  private lastSignature = '';

  ngDoCheck(): void {
    this.refreshIfChanged(false);
  }

  /**
   * The tooltip flags and the settings are plain fields on services that child components and the 100 ms tick
   * change outside this view, so compare a signature of what the template reads (same pattern as
   * PlayerStatsComponent). Router, save and tutorial callbacks below mark the view themselves.
   */
  private refreshIfChanged(redrawNow: boolean): void {
    const sig = [
      this.showTooltip, this.showSkillTooltip, this.hoverItem?.name, this.hoverSkill?.name,
      this.safeShowPercents(), this.mouseX, this.mouseY
    ].join('|');
    if (sig === this.lastSignature) return;
    this.lastSignature = sig;
    if (redrawNow) this.cdr.detectChanges(); else this.cdr.markForCheck();
  }

  private safeShowPercents(): boolean | undefined {
    try { return this.showPercents; } catch { return undefined; }
  }

  /** fu-257: fetch the lazy tutorial chunk on idle so it is ready before the first tutorial step. */
  preloadTutorial = (): void => {
    const load = () => { void LAZY_PAGES['tutorial']?.(); };
    const ric = (window as any).requestIdleCallback as ((cb: () => void) => void) | undefined;
    if (ric) ric(load); else setTimeout(load, 1);
  };

  ngOnInit(): void {
    this.preloadTutorial();
    document.addEventListener('scroll', this.clearTooltips, true);
    document.addEventListener('toggle', this.clearTooltips, true);
    this.refreshSub = interval(250).subscribe(() => this.refreshIfChanged(true));
    // Set up save callback for kills (to avoid circular dependency)
    this.combatManagerService.onKillCallback = () => {
      // Throttled: the save manager collapses bursts into one write.
      if (this.inGame && this.saveSlotManager.getCurrentSlotValue() !== null) {
        this.saveSlotManager.requestSaveCurrentSlot();
      }
    };

    this.gameSaveService.saveError$.pipe(takeUntil(this.destroy$)).subscribe((err: any) => {
      this.saveErrorMessage = typeof err === 'string' ? err : (err?.message ?? 'Saving failed. Export your save to be safe.');
      this.cdr.markForCheck();
    });
    this.gameSaveService.conflict$.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.conflictActive = true;
      this.cdr.markForCheck();
    });
    this.offlineProgress.onWelcomeBack = s => { this.welcomeBack = s; this.cdr.markForCheck(); };

    // Subscribe to tutorial page navigation
    this.tutorialService.getPageNavigation().pipe(
      takeUntil(this.destroy$)
    ).subscribe(page => {
      if (!this.inGame) return;
      devLog(`📄 Tutorial requested page change to: ${page}`);
      this.changePage(page);
      this.cdr.markForCheck();
    });

    this.router.events.pipe(
      filter(event => event instanceof NavigationStart),
      takeUntil(this.destroy$)
    ).subscribe(() => this.clearTooltips());

    // Handle route changes for URL-based save slots
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntil(this.destroy$)
    ).subscribe(() => {
      this.handleRouteChange();
      this.cdr.markForCheck();
    });

    // Handle initial route
    this.handleRouteChange();

    // Start autosave every 60 seconds (only saves if slot is active)
    this.autoSaveInterval = setInterval(async () => {
      if (this.inGame) {
        this.saveSlotManager.requestSaveCurrentSlot();
      }
    }, 60000);

    // Apply saved settings on startup
    const settings = this.saveSlotManager.getSettingsValue();
    this.combatManagerService.showPercents = settings.showPercents;
    // The header "Fast (dev)" toggle is the only speed control: on is 5x, off is 1x.
    let lastFastMode = settings.fastModeOn;
    this.combatManagerService.setSpeed(settings.fastModeOn ? 5 : 1);

    // Subscribe to settings changes
    this.saveSlotManager.getSettings().pipe(
      takeUntil(this.destroy$)
    ).subscribe(settings => {
      this.combatManagerService.showPercents = settings.showPercents;
      // Only react when the fast-mode setting itself changes, so a speed set
      // elsewhere (dev Turbo) survives unrelated settings updates.
      if (settings.fastModeOn !== lastFastMode) {
        lastFastMode = settings.fastModeOn;
        this.combatManagerService.setSpeed(settings.fastModeOn ? 5 : 1);
      }
    });
  }

  ngOnDestroy(): void {
    document.removeEventListener('scroll', this.clearTooltips, true);
    document.removeEventListener('toggle', this.clearTooltips, true);
    this.refreshSub?.unsubscribe();
    // Complete the destroy subject to unsubscribe from all observables
    this.destroy$.next();
    this.destroy$.complete();

    // The autosave interval outlives the component otherwise - it keeps firing
    // (and saving) after teardown, and holds the browser open in tests.
    this.offlineProgress.stop();
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = undefined;
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event?: any): void {
    if (this.inGame) {
      this.saveSlotManager.flushCurrentSlot();
    }
  }

  /** Skip link: focus the main region; preventDefault keeps the hash route (#/game/N) unchanged. */
  skipToMain(event: Event): void {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

  dismissSaveError(): void { this.saveErrorMessage = null; }

  overwriteOtherTab(): void {
    this.gameSaveService.resolveConflictOverwrite();
    this.conflictActive = false;
  }

  reloadPage(): void { window.location.reload(); }

  closeWelcomeBack(): void { this.welcomeBack = null; }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void { if (this.welcomeBack) this.closeWelcomeBack(); }

  formatAway(sec: number): string {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
  }

  private handleRouteChange(): void {
    const url = this.router.url;

    if (/\/dev(?:[/?#]|$)/.test(url)) {
      // Show dev page
      this.showDevPage = true;
      this.inGame = false;
      this.tutorialService.stopActiveTutorial();
    } else if (url.includes('/game/')) {
      // Show game
      this.showDevPage = false;
      const slotMatch = url.match(/\/game\/(\d+)/);
      if (slotMatch) {
        const slot = parseInt(slotMatch[1], 10);

        // Get query params from URL directly to avoid subscription issues
        const urlParams = new URLSearchParams(url.split('?')[1] || '');
        const classId = urlParams.get('class');

        if (classId) {
          // New game with class selection
          // IMPORTANT: Reset game state BEFORE setting current slot
          this.gameSaveService.resetToNewGame();

          this.saveSlotManager.createNewGame(slot);
          this.saveSlotManager.setCurrentSlot(slot);
          this.loadNewGame(slot, classId);

          // Clear query params after loading
          this.router.navigate(['/game', slot], { replaceUrl: true }).then();
        } else {
          // Load existing game
          this.loadGameFromUrl(slot);
        }
      }
    } else if (url.includes('/menu') || url === '/' || url === '') {
      // Show menu
      this.showDevPage = false;
      this.inGame = false;
      this.currentPage = 'home';

      // Tutorials belong to an active game - don't let one bleed onto the menu
      this.tutorialService.stopActiveTutorial();
    }
  }

  private loadGameFromUrl(slot: number): void {
    const data = this.saveSlotManager.loadSlot(slot);
    if (data) {
      this.saveSlotManager.setCurrentSlot(slot); // Set active slot
      const applied = this.gameSaveService.applySaveData(data);
      if (!applied.ok) {
        this.saveErrorMessage = 'Save damaged: this slot could not be loaded.';
        this.router.navigate(['/menu']).then();
        return;
      }
      this.inGame = true;
      this.currentPage = 'home';
      this.conflictActive = false;
      // Pay for time away (from the saved snapshot), then keep sampling rates.
      this.welcomeBack = this.offlineProgress.claim();
      this.offlineProgress.start();
    } else {
      // No save in this slot, redirect to menu
      this.router.navigate(['/menu']).then();
    }
  }

  private async loadNewGame(slot: number, classId: string): Promise<void> {
    this.inGame = true;
    this.cdr.markForCheck();
    this.playerManagerService.selectClass(classId as ClassId);
    this.currentPage = 'home';
    this.offlineProgress.start();

    // Save immediately after class selection
    await this.saveSlotManager.saveCurrentSlot();
  }
}

