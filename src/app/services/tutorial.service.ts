import { Injectable, Injector, OnDestroy, isDevMode } from '@angular/core';
import { GameEvent, GameEventsService } from './game-events.service';
import { BountyService } from './bounty.service';
import { BehaviorSubject, Observable, Subject, Subscription } from 'rxjs';
import { devLog } from './dev-log';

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
  /** CSS selector for a row of cards; the tooltip tucks above or below its first row (relics, fu-145). */
  rowGroup?: string;
  action?: () => void;
  condition?: () => boolean;
}

export interface Tutorial {
  id: string;
  name: string;
  triggerLevel?: number;
  triggerFlag?: keyof TutorialProgress['firstTimeFlags'];
  /** Fired by TutorialService itself from GameEventsService (see handleEvent), never by checkAndTriggerTutorial. */
  eventTrigger?: 'levelUp' | 'gate' | 'reforge' | 'bounty';
  steps: TutorialStep[];
  skippable: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TutorialService implements OnDestroy {
  private readonly TUTORIALS: Tutorial[] = [
    {
      id: 'combat-basics',
      name: 'Combat Basics',
      triggerLevel: 1,
      triggerFlag: 'firstCombat',
      skippable: true,
      steps: [
        {
          id: 'combat-1',
          title: 'Welcome to Combat!',
          description: 'This is where you battle monsters. Your character fights automatically - defeat them for XP, gold, and items!',
          targetElement: '.combat-container'
        },
        {
          id: 'combat-2',
          title: 'Health & Mana',
          description: 'Watch your HP (red) and Mana (blue) bars. Don\'t let HP reach zero!',
          targetElement: '.player-section'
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
          description: 'Items make you stronger. Click "Equip" to wear a better one, or discard the rest.',
          targetElement: '.comparison-container'
        },
        {
          id: 'items-2',
          title: 'Your Inventory',
          description: 'Your equipped gear lives here. Rarity runs Common (gray) → Uncommon (green) → Rare (blue) → Epic (purple) → Legendary (orange) → Mythic (red) → Set (pink).',
          targetElement: 'app-inventory'
        }
      ]
    },
    {
      id: 'smithing-unlock',
      name: 'Smithing',
      triggerLevel: 50,
      triggerFlag: 'firstSmithingUse',
      skippable: true,
      steps: [
        {
          id: 'smithing-1',
          title: '🔓 Smithing Unlocked!',
          description: 'You can now reinforce your items. Come back here any time using the hammer icon.',
          targetElement: 'app-header button[aria-label="Smithing"]'
        },
        {
          id: 'smithing-2',
          title: 'Reinforcement',
          description: 'Reinforcing items makes them stronger. Each level adds 10% to stats!',
          targetElement: '.smithing-page'
        },
        {
          id: 'smithing-3',
          title: 'Gold Cost',
          description: 'Upgrading costs gold. Spend wisely on your best items!',
          targetElement: '.smithing-page'
        }
      ]
    },
    {
      id: 'relics-unlock',
      name: 'Relics',
      triggerLevel: 25,
      triggerFlag: 'firstRelicEquip',
      skippable: true,
      steps: [
        {
          id: 'relics-1',
          title: '🔓 Relics Unlocked!',
          description: 'Relics provide powerful passive bonuses!',
          targetElement: 'app-header button[aria-label="Relics"]',
          rowGroup: '.relic-list .relic-card'
        },
        {
          id: 'relics-2',
          title: 'Equip a Relic',
          description: 'Only ONE relic can be equipped at a time. Choose wisely!',
          targetElement: '.relic-list .relic-card',
          rowGroup: '.relic-list .relic-card'
        },
        {
          id: 'relics-3',
          title: 'Leveling Relics',
          description: 'Equipped relics gain XP and level up. At level 50, they ASCEND!',
          targetElement: '.relic-list'
        },
        {
          id: 'relics-4',
          title: 'Ascension Power',
          description: 'Ascended relics provide bonuses even when not equipped!',
          targetElement: '.relic-list'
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
          description: 'Bosses guard every 25th level. You earned a SET ITEM! Set items have pink borders and special powers.',
          targetElement: '.summary-section'
        },
        {
          id: 'sets-2',
          title: 'The Vault',
          description: 'Set items are stored in your VAULT forever. You never lose them!',
          targetElement: 'app-header button[aria-label="Item Sets"]'
        },
        {
          id: 'sets-3',
          title: 'Set Bonuses',
          description: 'Collect multiple pieces of a set for powerful bonuses at 2, 4, and 6 pieces!',
          targetElement: '.set-bonuses'
        },
        {
          id: 'sets-4',
          title: 'Free Swapping',
          description: 'Swap between vault set items for free anytime!',
          targetElement: '.pieces-grid'
        }
      ]
    },
    {
      id: 'prestige-unlock',
      name: 'Prestige',
      triggerLevel: 200,
      triggerFlag: 'firstPrestigeView',
      skippable: true,
      steps: [
        {
          id: 'prestige-1',
          title: '🔓 Prestige Unlocked!',
          description: 'Prestige choices matter: you pick which paths to grow, and every pick is permanent.',
          targetElement: 'app-header button[aria-label="Prestige"]'
        },
        {
          id: 'prestige-2',
          title: 'Prestige XP',
          description: 'You earn 1 Prestige XP per monster kill, from the very start. It is never lost - not on death, not on rebirth.',
          targetElement: '.prestige-xp-display'
        },
        {
          id: 'prestige-3',
          title: 'Choose Your Path',
          description: 'Spend XP to unlock tiers in any of the five paths: Blademaster, Juggernaut, Arcanist, Stalker, or Collector.',
          targetElement: '.path-selection'
        },
        {
          id: 'prestige-4',
          title: 'Permanent Power',
          description: 'Every tier you unlock is permanent and stacks with your relics, research, and set bonuses.',
          targetElement: '.intro'
        }
      ]
    },
    {
      id: 'class-skills',
      name: 'Your Class and Skills',
      eventTrigger: 'levelUp',
      skippable: true,
      steps: [
        {
          id: 'class-skills-1',
          title: 'Your Class',
          description: 'Your class sets your stats and skills. Skills cast automatically in fights, using mana.',
          targetElement: 'app-player-stats'
        },
        {
          id: 'class-skills-2',
          title: 'Skill Points',
          description: 'Each level gives a skill point. Spend them on the skills page to raise a skill up to rank 10.',
          targetElement: 'app-header button[aria-label="Skills"]'
        }
      ]
    },
    {
      id: 'risk-speed',
      name: 'Risk and Speed',
      eventTrigger: 'levelUp',
      skippable: true,
      steps: [
        {
          id: 'risk-speed-1',
          title: 'Risk Policy',
          description: 'Pick how bold you are. Riskier fights pay more but can cost you the run.',
          targetElement: '.risk-section'
        }
      ]
    },
    {
      id: 'bestiary-intro',
      name: 'Bestiary',
      eventTrigger: 'levelUp',
      skippable: true,
      steps: [
        {
          id: 'bestiary-1',
          title: 'Bestiary',
          description: 'Every monster you slay is logged by zone. Kills at your best level earn permanent bonuses.',
          targetElement: 'app-header button[aria-label="Bestiary"]'
        },
        {
          id: 'bestiary-2',
          title: 'Affix Bonuses',
          description: 'Kill monsters with unique affixes to earn permanent bonuses. Only kills at or above your highest level count, and the bonuses survive rebirth.',
          targetElement: '[data-tutorial="bestiary-help"]'
        }
      ]
    },
    {
      id: 'research-unlock',
      name: 'Research Bank',
      triggerLevel: 150,
      skippable: true,
      steps: [
        {
          id: 'research-1',
          title: '🔓 Research Bank Unlocked!',
          description: 'Spend research credits on permanent upgrades. Open the Research Bank any time from the header.',
          targetElement: 'app-header button[aria-label="Research Bank"]'
        },
        {
          id: 'research-2',
          title: 'Permanent Upgrades',
          description: 'You earn 1 research credit for every monster killed. Each upgrade caps at level 10, costs rise steeply, and every upgrade survives rebirth.',
          targetElement: '[data-tutorial="research-upgrades"]'
        }
      ]
    },
    {
      id: 'awakening-unlock',
      name: 'Relic Awakening',
      triggerLevel: 350,
      skippable: true,
      steps: [
        {
          id: 'awakening-1',
          title: '🔓 Relic Awakening Unlocked!',
          description: 'Relics that have ascended can now be awakened for extra stars of bonus power.',
          targetElement: '[data-tutorial="relic-awaken-info"]'
        },
        {
          id: 'awakening-2',
          title: 'Awaken a Relic',
          description: 'Press Awaken on an ascended relic and spend relic materials from bosses. Each star adds a bonus, and each costs more than the last.',
          targetElement: '.relic-list'
        }
      ]
    },
    {
      id: 'boss-gate',
      name: 'Boss Gate',
      eventTrigger: 'gate',
      skippable: true,
      steps: [
        {
          id: 'boss-gate-1',
          title: 'Boss Gate',
          description: 'A boss guards every 25th level. You earn almost no XP until it falls. It attempts you every 4th fight.',
          targetElement: '.gate-banner'
        }
      ]
    },
    {
      id: 'reforge-intro',
      name: 'Reforge',
      eventTrigger: 'reforge',
      skippable: true,
      steps: [
        {
          id: 'reforge-1',
          title: 'Reforge and Rebirth',
          description: 'Stuck at a gate? Reforge your weapon to a higher tier and restart the run, stronger. You keep your class, skills and prestige; everything else starts over. The Reforge button first appears at level 25.',
          targetElement: '.reforge-button'
        }
      ]
    },
    {
      id: 'journal-intro',
      name: 'Journal',
      eventTrigger: 'bounty',
      skippable: true,
      steps: [
        {
          id: 'journal-1',
          title: 'Bounty Complete!',
          description: 'Open the Journal to claim your reward. Bounties and achievements live there.',
          targetElement: 'app-header button[aria-label="Journal"]'
        }
      ]
    }
  ];

  /** Minimum breathing room between one tutorial ending and the next one starting. */
  private readonly QUEUE_GAP_MS = 5000;

  private progressSubject = new BehaviorSubject<TutorialProgress>(this.getDefaultProgress());
  private currentTutorialSubject = new BehaviorSubject<Tutorial | null>(null);
  private currentStepIndexSubject = new BehaviorSubject<number>(0);
  private pageNavigationSubject = new Subject<string>();
  private tutorialQueue: string[] = []; // Queue of tutorial IDs waiting to start
  private queueTimeout: any = null; // Pending processQueue timer
  /**
   * A page tutorial navigates first and shows ~800 ms later. While it waits it is
   * still the active tutorial: nothing else may start (two starts used to overlap,
   * the later timer replacing the first) and skip/stop must cancel it.
   */
  private pendingTutorial: Tutorial | null = null;
  private navTimeout: any = null;

  private lastLevel = 1;
  private warnedSteps = new Set<string>();
  private eventsSub?: Subscription;

  constructor(private injector?: Injector, events?: GameEventsService) {
    this.loadProgress();
    this.eventsSub = events?.events$.subscribe(e => this.handleEvent(e));
  }

  /** Event-driven triggers for the newer tutorials. */
  private handleEvent(e: GameEvent): void {
    switch (e.type) {
      case 'levelUp':
        this.lastLevel = e.level;
        this.triggerByEvent('levelUp', e.level);
        if (e.level >= 25) this.triggerByEvent('gate', e.level);
        break;
      case 'death':
        if (this.lastLevel >= 25) this.triggerByEvent('reforge', this.lastLevel);
        break;
      case 'kill':
        this.ensureCombatBasics(e.monsterLevel);
        if (this.hasClaimableBounty()) this.triggerByEvent('bounty', this.lastLevel);
        break;
      case 'loot':
        this.ensureFirstItem(e.outcome);
        break;
    }
  }

  /**
   * Safety net for JRN-4: the combat-manager fires 'firstCombat' from a 1 s timer at the first
   * fight, but starting a new game clears that timer, so on a clean save Combat Basics never showed.
   * The first early kill queues it here instead (a no-op once the flag is set).
   */
  private ensureCombatBasics(monsterLevel: number): void {
    if (monsterLevel > 3 || this.progressSubject.value.firstTimeFlags.firstCombat) return;
    this.checkAndTriggerTutorial(1, 'firstCombat');
  }

  /**
   * Safety net for audit #51: the combat-manager triggers 'You Got an Item!' once, from a timer on the
   * first kill, and that timer can be lost (new game) or hit while Combat Basics is showing. The first
   * early prize waiting for a decision queues it here instead; checkAndTriggerTutorial queues behind an
   * active step and the flag/completed checks keep it from ever showing twice.
   */
  private ensureFirstItem(outcome: string): void {
    if (outcome !== 'pending' || this.lastLevel > 2 || this.progressSubject.value.firstTimeFlags.firstItemEquip) return;
    this.checkAndTriggerTutorial(this.lastLevel, 'firstItemEquip');
  }

  private hasClaimableBounty(): boolean {
    try {
      return this.injector!.get(BountyService).claimableCount > 0;
    } catch {
      return false;
    }
  }

  /** Minimum player level for the level-up driven tutorials. */
  private static readonly EVENT_MIN_LEVEL: Record<string, number> = {
    'class-skills': 50, 'risk-speed': 3, 'bestiary-intro': 10
  };

  private triggerByEvent(kind: NonNullable<Tutorial['eventTrigger']>, level: number): void {
    const progress = this.progressSubject.value;
    if (!progress.showTips) return;
    const current = this.activeTutorial;
    for (const t of this.TUTORIALS) {
      if (t.eventTrigger !== kind) continue;
      if (level < (TutorialService.EVENT_MIN_LEVEL[t.id] ?? 0)) continue;
      if (progress.completedTutorials.includes(t.id) || progress.skippedTutorials.includes(t.id)) continue;
      if (this.tutorialQueue.includes(t.id) || current?.id === t.id) continue;
      this.tutorialQueue.push(t.id);
    }
    if (this.tutorialQueue.length && !this.activeTutorial && !this.queueTimeout) {
      this.processQueue();
    }
  }

  /** Dev-only: warn once per step when its highlight selector matches nothing. */
  warnMissingTarget(step: TutorialStep): void {
    if (!isDevMode() || !step.targetElement || this.warnedSteps.has(step.id)) return;
    this.warnedSteps.add(step.id);
    console.warn(`Tutorial target element not found: ${step.targetElement} (step ${step.id})`);
  }

  /** Clears the pending queue timer so specs don't hold the test browser open. */
  ngOnDestroy(): void {
    this.eventsSub?.unsubscribe();
    this.clearActive();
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
    const currentTutorial = this.activeTutorial;

    // Player turned tutorials off entirely - never queue anything again
    if (!progress.showTips) {
      return;
    }

    // Find tutorial to trigger
    const tutorial = this.TUTORIALS.find(t => {
      if (t.eventTrigger) return false;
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

      // Every declared trigger must be satisfied. A tutorial that declares both a
      // level and a flag needs BOTH - otherwise reaching the level alone would
      // announce a reward the player never actually received (e.g. the level 25
      // set-item tutorial firing when no set item dropped).
      const levelOk = t.triggerLevel === undefined || level >= t.triggerLevel;
      const flagOk = t.triggerFlag === undefined ||
        (flag === t.triggerFlag && !progress.firstTimeFlags[t.triggerFlag]);

      return levelOk && flagOk;
    });

    if (tutorial) {
      // Add to queue instead of starting immediately
      this.tutorialQueue.push(tutorial.id);
      devLog(`📚 Tutorial queued: ${tutorial.name} (${this.tutorialQueue.length} in queue)`);

      // Mark first-time flag
      if (flag && tutorial.triggerFlag === flag) {
        this.markFirstTime(flag);
      }

      // If no tutorial is currently active (and none is already waiting out the
      // cooldown gap), start the queue
      if (!this.activeTutorial && !this.queueTimeout) {
        this.processQueue();
      }
    }
  }

  /** Wait out the cooldown gap before starting the next queued tutorial. */
  private scheduleQueue(): void {
    if (this.queueTimeout) {
      clearTimeout(this.queueTimeout);
    }
    this.queueTimeout = setTimeout(() => {
      this.queueTimeout = null;
      this.processQueue();
    }, this.QUEUE_GAP_MS);
  }

  private processQueue(): void {
    // If there's a tutorial running (or waiting out its navigation), don't start another
    if (this.activeTutorial) {
      return;
    }

    // If queue is empty, we're done
    if (this.tutorialQueue.length === 0) {
      return;
    }

    // Get next tutorial from queue
    const nextTutorialId = this.tutorialQueue.shift();
    if (nextTutorialId) {
      devLog(`▶️ Starting tutorial from queue: ${nextTutorialId}`);
      this.startTutorial(nextTutorialId);
    }
  }

  /** Page each page-specific tutorial belongs to (tutorial id to page id). */
  private readonly pageNavigationMap: Readonly<Record<string, string>> = {
    'smithing-unlock': 'smithing',
    'relics-unlock': 'relics',
    'research-unlock': 'research',
    'awakening-unlock': 'relics',
    'bestiary-intro': 'bestiary',
    'set-items-first': 'sets',
    'prestige-unlock': 'prestige',
    'risk-speed': 'home',
    'boss-gate': 'home',
    'reforge-intro': 'home'
  };

  private static readonly PAGE_LABELS: Readonly<Record<string, string>> = {
    home: 'Combat', skills: 'Skills', bestiary: 'Bestiary', sets: 'Item Sets', research: 'Research Bank',
    loadouts: 'Loadouts', smithing: 'Smithing', relics: 'Relics', journal: 'Journal', prestige: 'Prestige'
  };

  /** fu-152: the page (id and display label) the current tutorial belongs to, or null when it has none mapped. */
  getCurrentTutorialPage(): { id: string; label: string } | null {
    const tutorial = this.currentTutorialSubject.value;
    const id = tutorial ? this.pageNavigationMap[tutorial.id] : undefined;
    if (!id) return null;
    return { id, label: TutorialService.PAGE_LABELS[id] ?? id };
  }

  /** fu-152: switch the app back to the current tutorial's page (re-emits the page navigation). */
  navigateToTutorialPage(): void {
    const page = this.getCurrentTutorialPage();
    if (page) this.pageNavigationSubject.next(page.id);
  }

  startTutorial(tutorialId: string): void {
    const tutorial = this.TUTORIALS.find(t => t.id === tutorialId);
    if (!tutorial) return;
    this.cancelPending();

    // NOTE: fast mode is paused/resumed by CombatManagerService, which subscribes to
    // getCurrentTutorial(). Keeping that dependency one-way avoids a circular import.

    // Emit page navigation for page-specific tutorials
    const targetPage = this.pageNavigationMap[tutorialId];
    if (targetPage) {
      // Navigate first, then show tutorial after a short delay
      devLog(`🔀 Tutorial navigating to page: ${targetPage}`);
      this.pageNavigationSubject.next(targetPage);
      this.pendingTutorial = tutorial;
      this.navTimeout = setTimeout(() => {
        this.navTimeout = null;
        this.pendingTutorial = null;
        devLog(`✅ Tutorial starting after navigation: ${tutorial.name}`);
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

    // Process next tutorial in queue, after a gap so they don't stack up
    this.scheduleQueue();
  }

  /**
   * Turn tutorials off for good: marks every tutorial skipped, empties the queue
   * and prevents anything new from being triggered.
   */
  skipAllTutorials(): void {
    const progress = this.progressSubject.value;

    for (const tutorial of this.TUTORIALS) {
      if (!progress.completedTutorials.includes(tutorial.id) &&
          !progress.skippedTutorials.includes(tutorial.id)) {
        progress.skippedTutorials.push(tutorial.id);
      }
    }
    progress.showTips = false;

    this.progressSubject.next(progress);
    this.saveProgress();

    this.clearActive();
  }

  /**
   * Dismiss whatever is on screen and drop the queue without recording anything
   * as skipped (used when leaving the game for the main menu).
   */
  stopActiveTutorial(): void {
    if (!this.activeTutorial && this.tutorialQueue.length === 0) return;

    this.clearActive();
  }

  private clearActive(): void {
    this.tutorialQueue = [];
    if (this.queueTimeout) {
      clearTimeout(this.queueTimeout);
      this.queueTimeout = null;
    }
    this.cancelPending();
    this.currentTutorialSubject.next(null);
    this.currentStepIndexSubject.next(0);
  }

  /** The tutorial on screen, or the one waiting out its page navigation. */
  private get activeTutorial(): Tutorial | null {
    return this.currentTutorialSubject.value ?? this.pendingTutorial;
  }

  private cancelPending(): void {
    if (this.navTimeout) {
      clearTimeout(this.navTimeout);
      this.navTimeout = null;
    }
    this.pendingTutorial = null;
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

    // Process next tutorial in queue, after a gap so they don't stack up
    this.scheduleQueue();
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

    this.clearActive();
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
      current: this.activeTutorial?.id || null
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

  /**
   * Tutorial progress is persisted as part of the per-slot save payload
   * (see GameSaveService), not in its own global localStorage key - otherwise
   * every character on the machine would share one set of tutorials.
   * These remain as explicit no-op seams so callers read naturally.
   */
  private loadProgress(): void {
    // Intentionally empty: state arrives via importProgress() when a slot loads.
  }

  private saveProgress(): void {
    // Intentionally empty: state is written by the slot autosave.
  }

  // Export/Import for save system integration
  exportProgress(): TutorialProgress {
    return { ...this.progressSubject.value };
  }

  importProgress(progress: Partial<TutorialProgress>): void {
    // Merge onto defaults, not onto whatever character was loaded before, so
    // switching slots can't carry another character's tutorial state across.
    const defaults = this.getDefaultProgress();
    this.progressSubject.next({
      ...defaults,
      ...progress,
      firstTimeFlags: { ...defaults.firstTimeFlags, ...(progress.firstTimeFlags ?? {}) }
    });
    this.saveProgress();
  }
}

