import { Injectable, Injector } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

export interface TutorialProgress {
  completedTutorials: string[];
  skippedTutorials: string[];
  currentTutorial: string | null;
  showTips: boolean;
  firstTimeFlags: {
    firstCombat: boolean;
    firstLevelUp: boolean;
    firstItemEquip: boolean;
    firstDeath: boolean;
    firstBossKill: boolean;
    firstSetItem: boolean;
    firstSmithingUse: boolean;
    firstRelicEquip: boolean;
    firstPrestigeView: boolean;
    firstVaultUse: boolean;
  };
}

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  targetElement?: string; // CSS selector for element to highlight
  position?: 'top' | 'bottom' | 'left' | 'right';
  action?: () => void;
  condition?: () => boolean;
}

export interface Tutorial {
  id: string;
  name: string;
  triggerLevel?: number;
  triggerFlag?: keyof TutorialProgress['firstTimeFlags'];
  steps: TutorialStep[];
  skippable: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TutorialService {
  private readonly TUTORIALS: Tutorial[] = [
    {
      id: 'combat-basics',
      name: 'Combat Basics',
      triggerLevel: 1,
      triggerFlag: 'firstCombat',
      skippable: false,
      steps: [
        {
          id: 'combat-1',
          title: 'Welcome to Combat!',
          description: 'This is where you battle monsters. Your character fights automatically!',
          targetElement: '.combat-container',
          position: 'bottom'
        },
        {
          id: 'combat-2',
          title: 'Health & Mana',
          description: 'Watch your HP (red) and Mana (blue) bars. Don\'t let HP reach zero!',
          targetElement: '.player-section',
          position: 'right'
        },
        {
          id: 'combat-3',
          title: 'Your Enemy',
          description: 'Defeat monsters to gain XP, gold, and items!',
          targetElement: '.monster-section',
          position: 'left'
        },
        {
          id: 'combat-4',
          title: 'Win Your First Battle!',
          description: 'Wait for combat to finish. Victory grants you rewards!',
          targetElement: '.combat-container',
          position: 'bottom'
        }
      ]
    },
    {
      id: 'items-and-inventory',
      name: 'Items & Inventory',
      triggerFlag: 'firstItemEquip',
      skippable: true,
      steps: [
        {
          id: 'items-1',
          title: 'You Got an Item!',
          description: 'Items make you stronger. Click "Equip" to wear them.',
          targetElement: '.comparison-container',
          position: 'right'
        },
        {
          id: 'items-2',
          title: 'Your Inventory',
          description: 'View all your equipped items here. Better items = more power!',
          targetElement: 'app-inventory',
          position: 'right'
        },
        {
          id: 'items-3',
          title: 'Item Rarity',
          description: 'Items come in rarities: Common (gray), Uncommon (green), Rare (blue), Epic (purple), Legendary (orange), Mythic (red), and Set (pink)!',
          targetElement: 'app-inventory',
          position: 'right'
        }
      ]
    },
    {
      id: 'smithing-unlock',
      name: 'Smithing',
      triggerLevel: 5,
      triggerFlag: 'firstSmithingUse',
      skippable: true,
      steps: [
        {
          id: 'smithing-1',
          title: '🔓 Smithing Unlocked!',
          description: 'You can now upgrade your items! Click the hammer icon to access Smithing.',
          targetElement: 'app-header button[title="Smithing"]',
          position: 'bottom'
        },
        {
          id: 'smithing-2',
          title: 'Reinforcement',
          description: 'Reinforcing items makes them stronger. Each level adds 10% to stats!',
          targetElement: '.smithing-container',
          position: 'top'
        },
        {
          id: 'smithing-3',
          title: 'Gold Cost',
          description: 'Upgrading costs gold. Spend wisely on your best items!',
          targetElement: '.smithing-container',
          position: 'top'
        }
      ]
    },
    {
      id: 'relics-unlock',
      name: 'Relics',
      triggerLevel: 10,
      triggerFlag: 'firstRelicEquip',
      skippable: true,
      steps: [
        {
          id: 'relics-1',
          title: '🔓 Relics Unlocked!',
          description: 'Relics provide powerful passive bonuses!',
          targetElement: 'app-header button[title="Relics"]',
          position: 'bottom'
        },
        {
          id: 'relics-2',
          title: 'Equip a Relic',
          description: 'Only ONE relic can be equipped at a time. Choose wisely!',
          targetElement: '.relic-list',
          position: 'top'
        },
        {
          id: 'relics-3',
          title: 'Leveling Relics',
          description: 'Equipped relics gain XP and level up. At level 50, they ASCEND!',
          targetElement: '.relic-list',
          position: 'top'
        },
        {
          id: 'relics-4',
          title: 'Ascension Power',
          description: 'Ascended relics provide bonuses even when not equipped!',
          targetElement: '.relic-list',
          position: 'top'
        }
      ]
    },
    {
      id: 'set-items-first',
      name: 'Set Items',
      triggerLevel: 25,
      triggerFlag: 'firstSetItem',
      skippable: true,
      steps: [
        {
          id: 'sets-1',
          title: '🎯 Boss Defeated!',
          description: 'You earned a SET ITEM! Set items have pink borders and special powers.',
          targetElement: '.comparison-container',
          position: 'right'
        },
        {
          id: 'sets-2',
          title: 'The Vault',
          description: 'Set items are stored in your VAULT forever. You never lose them!',
          targetElement: 'app-header button[title="Item Sets"]',
          position: 'bottom'
        },
        {
          id: 'sets-3',
          title: 'Set Bonuses',
          description: 'Collect multiple pieces of a set for powerful bonuses at 2, 4, and 6 pieces!',
          targetElement: '.set-info',
          position: 'top'
        },
        {
          id: 'sets-4',
          title: 'Free Swapping',
          description: 'Swap between vault set items for free anytime!',
          targetElement: '.set-grid',
          position: 'top'
        }
      ]
    },
    {
      id: 'prestige-unlock',
      name: 'Prestige',
      triggerLevel: 50,
      triggerFlag: 'firstPrestigeView',
      skippable: true,
      steps: [
        {
          id: 'prestige-1',
          title: '🔓 Prestige Unlocked!',
          description: 'You can now Prestige for ultimate power!',
          targetElement: 'app-header button[title="Prestige"]',
          position: 'bottom'
        },
        {
          id: 'prestige-2',
          title: '⚠️ WARNING',
          description: 'Prestiging resets your level and items, BUT grants powerful permanent bonuses!',
          targetElement: '.prestige-warning',
          position: 'bottom'
        },
        {
          id: 'prestige-3',
          title: 'Choose Your Path',
          description: 'Select a prestige path: Blademaster, Juggernaut, Arcanist, or Stalker. Each has unique bonuses!',
          targetElement: '.prestige-paths',
          position: 'bottom'
        },
        {
          id: 'prestige-4',
          title: 'What You Keep',
          description: 'You keep: Prestige bonuses, ascended relics, set vault, and research. You lose: Level, items, and gold.',
          targetElement: '.prestige-info',
          position: 'top'
        }
      ]
    }
  ];

  private progressSubject = new BehaviorSubject<TutorialProgress>(this.getDefaultProgress());
  private currentTutorialSubject = new BehaviorSubject<Tutorial | null>(null);
  private currentStepIndexSubject = new BehaviorSubject<number>(0);
  private pageNavigationSubject = new Subject<string>();
  private tutorialQueue: string[] = []; // Queue of tutorial IDs waiting to start
  private combatManagerService: any; // Lazy-loaded to avoid circular dependency

  constructor(private injector: Injector) {
    this.loadProgress();
  }

  private getCombatManager(): any {
    if (!this.combatManagerService) {
      this.combatManagerService = this.injector.get('CombatManagerService' as any);
    }
    return this.combatManagerService;
  }

  getProgress(): Observable<TutorialProgress> {
    return this.progressSubject.asObservable();
  }

  getCurrentTutorial(): Observable<Tutorial | null> {
    return this.currentTutorialSubject.asObservable();
  }

  getPageNavigation(): Observable<string> {
    return this.pageNavigationSubject.asObservable();
  }

  getCurrentStepIndex(): Observable<number> {
    return this.currentStepIndexSubject.asObservable();
  }

  get currentStep(): TutorialStep | null {
    const tutorial = this.currentTutorialSubject.value;
    const index = this.currentStepIndexSubject.value;
    if (!tutorial || index >= tutorial.steps.length) return null;
    return tutorial.steps[index];
  }

  checkAndTriggerTutorial(level: number, flag?: keyof TutorialProgress['firstTimeFlags']): void {
    const progress = this.progressSubject.value;
    const currentTutorial = this.currentTutorialSubject.value;

    // Find tutorial to trigger
    const tutorial = this.TUTORIALS.find(t => {
      // Check if already completed or skipped
      if (progress.completedTutorials.includes(t.id) || progress.skippedTutorials.includes(t.id)) {
        return false;
      }

      // Check if already in queue
      if (this.tutorialQueue.includes(t.id)) {
        return false;
      }

      // Check if currently active
      if (currentTutorial && currentTutorial.id === t.id) {
        return false;
      }

      // Check level trigger
      if (t.triggerLevel && level >= t.triggerLevel) {
        return true;
      }

      // Check flag trigger
      if (t.triggerFlag && flag === t.triggerFlag && !progress.firstTimeFlags[flag]) {
        return true;
      }

      return false;
    });

    if (tutorial) {
      // Add to queue instead of starting immediately
      this.tutorialQueue.push(tutorial.id);
      console.log(`📚 Tutorial queued: ${tutorial.name} (${this.tutorialQueue.length} in queue)`);

      // Mark first-time flag
      if (flag && tutorial.triggerFlag === flag) {
        this.markFirstTime(flag);
      }

      // If no tutorial is currently active, start the queue
      if (!this.currentTutorialSubject.value) {
        this.processQueue();
      }
    }
  }

  private processQueue(): void {
    // If there's a tutorial running, don't start another
    if (this.currentTutorialSubject.value) {
      return;
    }

    // If queue is empty, we're done
    if (this.tutorialQueue.length === 0) {
      return;
    }

    // Get next tutorial from queue
    const nextTutorialId = this.tutorialQueue.shift();
    if (nextTutorialId) {
      console.log(`▶️ Starting tutorial from queue: ${nextTutorialId}`);
      this.startTutorial(nextTutorialId);
    }
  }

  startTutorial(tutorialId: string): void {
    const tutorial = this.TUTORIALS.find(t => t.id === tutorialId);
    if (!tutorial) return;

    // Pause fast mode for tutorial
    try {
      const combatManager = this.getCombatManager();
      if (combatManager && combatManager.pauseFastModeForTutorial) {
        combatManager.pauseFastModeForTutorial();
      }
    } catch (e) {
      console.warn('Could not pause fast mode:', e);
    }

    // Emit page navigation for page-specific tutorials
    const pageNavigationMap: Record<string, string> = {
      'smithing-unlock': 'smithing',
      'relics-unlock': 'relics',
      'set-items-first': 'sets',
      'prestige-unlock': 'prestige'
    };

    const targetPage = pageNavigationMap[tutorialId];
    if (targetPage) {
      // Navigate first, then show tutorial after a short delay
      console.log(`🔀 Tutorial navigating to page: ${targetPage}`);
      this.pageNavigationSubject.next(targetPage);
      setTimeout(() => {
        console.log(`✅ Tutorial starting after navigation: ${tutorial.name}`);
        this.currentTutorialSubject.next(tutorial);
        this.currentStepIndexSubject.next(0);
      }, 800); // Increased delay to let page fully render
    } else {
      // Show tutorial immediately for combat/items tutorials
      this.currentTutorialSubject.next(tutorial);
      this.currentStepIndexSubject.next(0);
    }
  }

  nextStep(): void {
    const tutorial = this.currentTutorialSubject.value;
    const currentIndex = this.currentStepIndexSubject.value;

    if (!tutorial) return;

    if (currentIndex < tutorial.steps.length - 1) {
      this.currentStepIndexSubject.next(currentIndex + 1);
    } else {
      this.completeTutorial();
    }
  }

  previousStep(): void {
    const currentIndex = this.currentStepIndexSubject.value;
    if (currentIndex > 0) {
      this.currentStepIndexSubject.next(currentIndex - 1);
    }
  }

  skipTutorial(): void {
    const tutorial = this.currentTutorialSubject.value;
    if (!tutorial) return;

    const progress = this.progressSubject.value;
    progress.skippedTutorials.push(tutorial.id);
    this.progressSubject.next(progress);
    this.saveProgress();

    this.currentTutorialSubject.next(null);
    this.currentStepIndexSubject.next(0);

    // Resume fast mode after tutorial
    try {
      const combatManager = this.getCombatManager();
      if (combatManager && combatManager.resumeFastModeAfterTutorial) {
        combatManager.resumeFastModeAfterTutorial();
      }
    } catch (e) {
      console.warn('Could not resume fast mode:', e);
    }

    // Process next tutorial in queue
    setTimeout(() => this.processQueue(), 500);
  }

  completeTutorial(): void {
    const tutorial = this.currentTutorialSubject.value;
    if (!tutorial) return;

    const progress = this.progressSubject.value;
    if (!progress.completedTutorials.includes(tutorial.id)) {
      progress.completedTutorials.push(tutorial.id);
      this.progressSubject.next(progress);
      this.saveProgress();
    }

    this.currentTutorialSubject.next(null);
    this.currentStepIndexSubject.next(0);

    // Resume fast mode after tutorial
    try {
      const combatManager = this.getCombatManager();
      if (combatManager && combatManager.resumeFastModeAfterTutorial) {
        combatManager.resumeFastModeAfterTutorial();
      }
    } catch (e) {
      console.warn('Could not resume fast mode:', e);
    }

    // Process next tutorial in queue
    setTimeout(() => this.processQueue(), 500);
  }

  markFirstTime(flag: keyof TutorialProgress['firstTimeFlags']): void {
    const progress = this.progressSubject.value;
    progress.firstTimeFlags[flag] = true;
    this.progressSubject.next(progress);
    this.saveProgress();
  }

  resetTutorials(): void {
    const defaultProgress = this.getDefaultProgress();
    this.progressSubject.next(defaultProgress);
    this.saveProgress();

    // Clear the queue
    this.tutorialQueue = [];

    // Clear current tutorial
    this.currentTutorialSubject.next(null);
    this.currentStepIndexSubject.next(0);
  }

  setShowTips(show: boolean): void {
    const progress = this.progressSubject.value;
    progress.showTips = show;
    this.progressSubject.next(progress);
    this.saveProgress();
  }

  getTutorialList(): Tutorial[] {
    return [...this.TUTORIALS];
  }

  getQueueStatus(): { queue: string[], current: string | null } {
    return {
      queue: [...this.tutorialQueue],
      current: this.currentTutorialSubject.value?.id || null
    };
  }

  isTutorialCompleted(tutorialId: string): boolean {
    return this.progressSubject.value.completedTutorials.includes(tutorialId);
  }

  isTutorialSkipped(tutorialId: string): boolean {
    return this.progressSubject.value.skippedTutorials.includes(tutorialId);
  }

  private getDefaultProgress(): TutorialProgress {
    return {
      completedTutorials: [],
      skippedTutorials: [],
      currentTutorial: null,
      showTips: true,
      firstTimeFlags: {
        firstCombat: false,
        firstLevelUp: false,
        firstItemEquip: false,
        firstDeath: false,
        firstBossKill: false,
        firstSetItem: false,
        firstSmithingUse: false,
        firstRelicEquip: false,
        firstPrestigeView: false,
        firstVaultUse: false
      }
    };
  }

  private loadProgress(): void {
    const saved = localStorage.getItem('tutorial-progress');
    if (saved) {
      try {
        const progress = JSON.parse(saved);
        this.progressSubject.next({ ...this.getDefaultProgress(), ...progress });
      } catch (e) {
        console.error('Failed to load tutorial progress', e);
      }
    }
  }

  private saveProgress(): void {
    const progress = this.progressSubject.value;
    localStorage.setItem('tutorial-progress', JSON.stringify(progress));
  }

  // Export/Import for save system integration
  exportProgress(): TutorialProgress {
    return { ...this.progressSubject.value };
  }

  importProgress(progress: Partial<TutorialProgress>): void {
    const current = this.progressSubject.value;
    this.progressSubject.next({ ...current, ...progress });
    this.saveProgress();
  }
}

