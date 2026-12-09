import { BehaviorSubject } from 'rxjs';
import { Tutorial, TutorialProgress } from '../services/tutorial.service';

/**
 * Test double for TutorialService.
 *
 * CombatManagerService subscribes to getCurrentTutorial() in its constructor, so any
 * spec that instantiates it needs a mock with the full observable surface - a bare
 * `{ checkAndTriggerTutorial }` object throws on construction.
 *
 * `currentTutorial$` is exposed so tests can drive tutorial start/stop transitions.
 */
export function createTutorialServiceMock() {
  const currentTutorial$ = new BehaviorSubject<Tutorial | null>(null);
  const queue: string[] = [];

  return {
    currentTutorial$,
    queue,

    checkAndTriggerTutorial: jasmine.createSpy('checkAndTriggerTutorial'),
    startTutorial: jasmine.createSpy('startTutorial'),
    nextStep: jasmine.createSpy('nextStep'),
    previousStep: jasmine.createSpy('previousStep'),
    skipTutorial: jasmine.createSpy('skipTutorial'),
    skipAllTutorials: jasmine.createSpy('skipAllTutorials'),
    completeTutorial: jasmine.createSpy('completeTutorial'),
    markFirstTime: jasmine.createSpy('markFirstTime'),
    resetTutorials: jasmine.createSpy('resetTutorials'),
    stopActiveTutorial: jasmine.createSpy('stopActiveTutorial'),
    navigateToTutorialPage: jasmine.createSpy('navigateToTutorialPage'),
    getCurrentTutorialPage: jasmine.createSpy('getCurrentTutorialPage').and.returnValue(null),
    setShowTips: jasmine.createSpy('setShowTips'),
    importProgress: jasmine.createSpy('importProgress'),

    getCurrentTutorial: () => currentTutorial$.asObservable(),
    getCurrentStepIndex: () => new BehaviorSubject<number>(0).asObservable(),
    getPageNavigation: () => new BehaviorSubject<string>('').asObservable(),
    getProgress: () => new BehaviorSubject<TutorialProgress>(defaultProgress()).asObservable(),
    getQueueStatus: () => ({ queue: [...queue], current: currentTutorial$.value?.id ?? null }),
    getTutorialList: () => [],
    isTutorialCompleted: () => false,
    isTutorialSkipped: () => false,
    exportProgress: () => defaultProgress()
  };
}

export function defaultProgress(): TutorialProgress {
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
