import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { Item } from "./models/item.model";
import { PlayerManagementService } from "./services/player-management.service";
import { Skill } from "./models/skill.model";
import { CombatManagerService } from "./services/combat-manager.service";
import { GameSaveService } from "./services/game-save.service";
import { SaveSlotManagerService } from "./services/save-slot-manager.service";
import { PlayerClass } from "./models/class.model";
import { TutorialService } from "./services/tutorial.service";
import { filter, takeUntil } from 'rxjs/operators';
import { Subject } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'IdleRPG';
  currentPage: string = 'home';
  inGame: boolean = false;
  showDevPage: boolean = false;
  playerClass: PlayerClass = new PlayerClass();
  mouseX: number = 0;
  mouseY: number = 0;

  private destroy$ = new Subject<void>();
  private autoSaveInterval?: any;

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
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

  async changePage(page: string): Promise<void> {
    const wasOnCombatPage = this.currentPage === 'home';
    this.currentPage = page;
    this.combatManagerService.isPaused = this.currentPage !== 'home';

    // If returning to combat page, restart combat
    if (!wasOnCombatPage && this.currentPage === 'home' && this.inGame) {
      console.log('Returning to combat page - restarting combat');
      this.combatManagerService.combatStart();
    }

    // Save when changing pages (await to ensure it completes)
    if (this.inGame) {
      await this.saveSlotManager.saveCurrentSlot();
    }
  }

  async returnToMenu(): Promise<void> {
    // Save current game and wait for it to complete
    await this.saveSlotManager.saveCurrentSlot();

    // Navigate to menu (will trigger route change and set inGame = false)
    await this.router.navigate(['/menu']);
  }

  constructor(
    private playerManagerService: PlayerManagementService,
    private combatManagerService: CombatManagerService,
    private gameSaveService: GameSaveService,
    private saveSlotManager: SaveSlotManagerService,
    private router: Router,
    private tutorialService: TutorialService
  ) {
  }

  ngOnInit(): void {
    // Set up save callback for kills (to avoid circular dependency)
    this.combatManagerService.onKillCallback = async () => {
      // Only save if we're actually in game and have an active slot
      if (this.inGame && this.saveSlotManager.getCurrentSlotValue() !== null) {
        await this.saveSlotManager.saveCurrentSlot();
      }
    };

    // Subscribe to tutorial page navigation
    this.tutorialService.getPageNavigation().pipe(
      takeUntil(this.destroy$)
    ).subscribe(page => {
      if (!this.inGame) return;
      console.log(`📄 Tutorial requested page change to: ${page}`);
      this.changePage(page);
    });

    // Handle route changes for URL-based save slots
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntil(this.destroy$)
    ).subscribe(() => {
      this.handleRouteChange();
    });

    // Handle initial route
    this.handleRouteChange();

    // Start autosave every 60 seconds (only saves if slot is active)
    this.autoSaveInterval = setInterval(async () => {
      if (this.inGame) {
        await this.saveSlotManager.saveCurrentSlot();
      }
    }, 60000);

    // Apply saved settings on startup
    const settings = this.saveSlotManager.getSettingsValue();
    this.combatManagerService.showPercents = settings.showPercents;
    this.combatManagerService.is_testing_mode = settings.autoMode;
    // `fastMode: true` means fast. The engine flag is its inverse.
    this.combatManagerService.is_slow_test_mode = !settings.fastMode;

    // Subscribe to settings changes
    this.saveSlotManager.getSettings().pipe(
      takeUntil(this.destroy$)
    ).subscribe(settings => {
      this.combatManagerService.showPercents = settings.showPercents;
      this.combatManagerService.is_testing_mode = settings.autoMode;
      // `fastMode: true` means fast. The engine flag is its inverse.
    this.combatManagerService.is_slow_test_mode = !settings.fastMode;
    });
  }

  ngOnDestroy(): void {
    // Complete the destroy subject to unsubscribe from all observables
    this.destroy$.next();
    this.destroy$.complete();

    // The autosave interval outlives the component otherwise - it keeps firing
    // (and saving) after teardown, and holds the browser open in tests.
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = undefined;
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  async onBeforeUnload(event: any): Promise<void> {
    if (this.inGame) {
      await this.saveSlotManager.saveCurrentSlot();
    }
  }

  private handleRouteChange(): void {
    const url = this.router.url;

    if (url.includes('/dev')) {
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
      this.gameSaveService.applySaveData(data);
      this.inGame = true;
      this.currentPage = 'home';
    } else {
      // No save in this slot, redirect to menu
      this.router.navigate(['/menu']).then();
    }
  }

  private async loadNewGame(slot: number, classId: string): Promise<void> {
    this.inGame = true;
    this.playerClass.selectClass(classId, 1);
    const passives = this.playerClass.getPassiveModifiers();
    // TODO: Apply passives to player
    console.log('Selected class:', classId, 'Passives:', passives);
    this.currentPage = 'home';

    // Save immediately after class selection
    await this.saveSlotManager.saveCurrentSlot();
  }
}

