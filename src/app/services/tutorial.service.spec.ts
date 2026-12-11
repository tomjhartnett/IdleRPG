import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { TutorialService } from './tutorial.service';
import { GameEvent, GameEventsService } from './game-events.service';
import { BountyService } from './bounty.service';

/**
 * Every targetElement selector in TUTORIALS, mapped to the template that renders it
 * (built by grepping src/app/**\/*.html). Update both when a template changes.
 */
const KNOWN_SELECTORS: Record<string, string> = {
  '.combat-container': 'combat-display',
  '.player-section': 'combat-display',
  '.comparison-container': 'player-info-panel',
  'app-inventory': 'app.component',
  'app-player-stats': 'app.component',
  '.smithing-page': 'smithing',
  '.relic-list': 'relic-page',
  '.relic-list .relic-card': 'relic-page',
  '.summary-section': 'set-conversion',
  '.set-bonuses': 'set-conversion',
  '.pieces-grid': 'set-conversion',
  '.prestige-xp-display': 'prestige-page',
  '.path-selection': 'prestige-page',
  '.intro': 'prestige-page',
  '.risk-section': 'encounter-panel',
  '.gate-banner': 'combat-display',
  '.reforge-button': 'player-stats',
  'app-header button[aria-label="Smithing"]': 'header',
  'app-header button[aria-label="Relics"]': 'header',
  'app-header button[aria-label="Item Sets"]': 'header',
  'app-header button[aria-label="Prestige"]': 'header',
  'app-header button[aria-label="Bestiary"]': 'header',
  'app-header button[aria-label="Skills"]': 'header',
  'app-header button[aria-label="Journal"]': 'header',
  'app-header button[aria-label="Research Bank"]': 'header',
  '[data-tutorial="research-upgrades"]': 'research-bank',
  '[data-tutorial="bestiary-help"]': 'player-bestiary',
  '[data-tutorial="relic-awaken-info"]': 'relic-page',
};

describe('TutorialService optional bounty lookup', () => {
  const probe = (injector: any): boolean => {
    const s = TestBed.inject(TutorialService);
    (s as any).injector = injector;
    return (s as any).hasClaimableBounty();
  };

  it('bounty service missing: no claimable bounty', () => {
    expect(probe({ get: () => null })).toBeFalse();
  });

  it('a real error from the bounty lookup is not swallowed', () => {
    expect(() => probe({ get: () => { throw new Error('boom'); } })).toThrowError(/boom/);
  });
});

describe('TutorialService', () => {
  let service: TutorialService;
  let events: GameEventsService;
  let claimable = 0;

  beforeEach(() => {
    claimable = 0;
    TestBed.configureTestingModule({
      providers: [{ provide: BountyService, useValue: { get claimableCount() { return claimable; } } }]
    });
    service = TestBed.inject(TutorialService);
    events = TestBed.inject(GameEventsService);
  });

  afterEach(() => service.ngOnDestroy());

  /** Ids that are active or waiting. */
  const seen = (): string[] => {
    const q = service.getQueueStatus();
    return q.current ? [q.current, ...q.queue] : q.queue;
  };

  it('every tutorial selector is in the known template allow-list', () => {
    for (const t of service.getTutorialList()) {
      for (const s of t.steps) {
        if (s.targetElement) {
          expect(KNOWN_SELECTORS[s.targetElement]).withContext(`${t.id}/${s.id}: ${s.targetElement}`).toBeDefined();
        }
      }
    }
  });

  it('relics-2 spotlights the first relic card, not the whole list (fu-134)', () => {
    const relics = service.getTutorialList().find(t => t.id === 'relics-unlock');
    const step = relics?.steps.find(s => s.id === 'relics-2');
    expect(step?.targetElement).toBe('.relic-list .relic-card');
  });

  it('relics-1 and relics-2 both set rowGroup to the relic cards, so the spotlight can cover the whole first row (fu-147)', () => {
    const relics = service.getTutorialList().find(t => t.id === 'relics-unlock');
    for (const id of ['relics-1', 'relics-2']) {
      expect(relics?.steps.find(s => s.id === id)?.rowGroup).withContext(id).toBe('.relic-list .relic-card');
    }
  });

  it('new tutorials have at most 2 steps', () => {
    for (const t of service.getTutorialList().filter(x => x.eventTrigger)) {
      expect(t.steps.length).toBeLessThanOrEqual(2);
    }
  });

  // A page tutorial waits ~800 ms after navigating before it shows; while it waits it
  // counts as the current tutorial (getQueueStatus), so seen() includes it.
  it('a level-9 level-up triggers risk-speed but not class-skills or the bestiary', () => {
    events.emit({ type: 'levelUp', level: 9 });
    expect(seen()).toContain('risk-speed');
    expect(seen()).not.toContain('class-skills');
    expect(seen()).not.toContain('bestiary-intro');
  });

  it('a second tutorial waits while the first is navigating, and starts nothing in between', () => {
    events.emit({ type: 'levelUp', level: 10 });
    expect(service.getQueueStatus()).toEqual({ current: 'risk-speed', queue: ['bestiary-intro'] });
  });

  it('risk-speed triggers from level 3 and bestiary at level 10', () => {
    events.emit({ type: 'levelUp', level: 2 });
    expect(seen()).toEqual([]);
    events.emit({ type: 'levelUp', level: 9 });
    expect(seen()).not.toContain('bestiary-intro');
    events.emit({ type: 'levelUp', level: 10 });
    expect(seen()).toContain('bestiary-intro');
    expect(seen()).not.toContain('class-skills');
  });

  it('class-skills triggers at level 50, when skills unlock', () => {
    events.emit({ type: 'levelUp', level: 49 });
    expect(seen()).not.toContain('class-skills');
    events.emit({ type: 'levelUp', level: 50 });
    expect(seen()).toContain('class-skills');
  });

  it('boss-gate triggers at level 25', () => {
    events.emit({ type: 'levelUp', level: 24 });
    expect(seen()).not.toContain('boss-gate');
    events.emit({ type: 'levelUp', level: 25 });
    expect(seen()).toContain('boss-gate');
  });

  it('research-unlock triggers from level 150 and navigates to research', () => {
    const pages: string[] = [];
    service.getPageNavigation().subscribe(p => pages.push(p));
    service.checkAndTriggerTutorial(149);
    expect(seen()).not.toContain('research-unlock');
    service.checkAndTriggerTutorial(150);
    expect(seen()).toContain('research-unlock');
    expect(pages).toContain('research');
    const t = service.getTutorialList().find(x => x.id === 'research-unlock')!;
    expect(t.steps.length).toBeGreaterThanOrEqual(2);
    expect(t.steps.length).toBeLessThanOrEqual(3);
  });

  it('awakening-unlock triggers from level 350 and navigates to relics', () => {
    // research-unlock (150) would otherwise be the active tutorial at 349
    service.importProgress({ completedTutorials: ['research-unlock'] });
    const pages: string[] = [];
    service.getPageNavigation().subscribe(p => pages.push(p));
    service.checkAndTriggerTutorial(349);
    expect(seen()).not.toContain('awakening-unlock');
    service.checkAndTriggerTutorial(350);
    expect(seen()).toContain('awakening-unlock');
    expect(pages).toContain('relics');
  });

  it('bestiary-intro has a page step and navigates to the bestiary', () => {
    // risk-speed (level 3) would otherwise run first
    service.importProgress({ completedTutorials: ['risk-speed'] });
    const pages: string[] = [];
    service.getPageNavigation().subscribe(p => pages.push(p));
    events.emit({ type: 'levelUp', level: 10 });
    expect(seen()).toContain('bestiary-intro');
    expect(pages).toContain('bestiary');
    const t = service.getTutorialList().find(x => x.id === 'bestiary-intro')!;
    expect(t.steps.map(s => s.targetElement)).toContain('[data-tutorial="bestiary-help"]');
  });

  it('reforge triggers on a death once the player has reached the gate', () => {
    events.emit({ type: 'death' });
    expect(seen()).not.toContain('reforge-intro');
    events.emit({ type: 'levelUp', level: 25 });
    events.emit({ type: 'death' });
    expect(seen()).toContain('reforge-intro');
  });

  it('first pending prize queues You Got an Item behind an active step, and only once', fakeAsync(() => {
    const loot: GameEvent = { type: 'loot', item: { name: 'Sword', rarity: 'common', level: 1, slot: 'weapon', iconPath: '' }, outcome: 'pending' };
    events.emit({ type: 'kill', monsterLevel: 1, rarity: 'common', tier: null, affixes: [], zoneId: 'z', isBoss: false });
    expect(service.getQueueStatus().current).toBe('combat-basics');
    events.emit(loot);
    expect(service.getQueueStatus().queue).toEqual(['items-and-inventory']);
    events.emit(loot);
    expect(service.getQueueStatus().queue).toEqual(['items-and-inventory']);
    service.completeTutorial();
    tick(5000);
    expect(service.getQueueStatus().current).toBe('items-and-inventory');
    service.completeTutorial();
    tick(5000);
    events.emit(loot);
    expect(seen()).toEqual([]);
  }));

  it('journal triggers when a bounty is claimable after a kill', () => {
    const kill: GameEvent = { type: 'kill', monsterLevel: 1, rarity: 'common', tier: null, affixes: [], zoneId: 'z', isBoss: false };
    events.emit(kill);
    expect(seen()).not.toContain('journal-intro');
    claimable = 1;
    events.emit(kill);
    expect(seen()).toContain('journal-intro');
  });

  it('skipAllTutorials terminates, leaves no current tutorial and an empty queue', fakeAsync(() => {
    events.emit({ type: 'levelUp', level: 30 });
    tick(800); // risk-speed navigates home, then shows
    let current: any = 'unset';
    service.getCurrentTutorial().subscribe(t => current = t).unsubscribe();
    expect(current).not.toBeNull();
    service.skipAllTutorials();
    service.skipAllTutorials();
    tick(10000);
    service.getCurrentTutorial().subscribe(t => current = t).unsubscribe();
    expect(current).toBeNull();
    expect(service.getQueueStatus()).toEqual({ current: null, queue: [] });
  }));

  it('skipping while a page tutorial is still navigating cancels it', fakeAsync(() => {
    events.emit({ type: 'levelUp', level: 10 });
    service.skipAllTutorials();
    tick(10000);
    let current: any = 'unset';
    service.getCurrentTutorial().subscribe(t => current = t).unsubscribe();
    expect(current).toBeNull();
    expect(service.getQueueStatus()).toEqual({ current: null, queue: [] });
  }));

  it('does not trigger when tips are off or the tutorial was already done', () => {
    service.skipAllTutorials();
    events.emit({ type: 'levelUp', level: 30 });
    expect(seen()).toEqual([]);
  });

  it('event tutorials are never picked up by checkAndTriggerTutorial', () => {
    service.checkAndTriggerTutorial(99);
    expect(seen().filter(id => ['class-skills', 'boss-gate', 'journal-intro'].includes(id))).toEqual([]);
  });

  it('warnMissingTarget warns once per step', () => {
    const warn = spyOn(console, 'warn');
    const step = { id: 'x', title: '', description: '', targetElement: '.nope' };
    service.warnMissingTarget(step);
    service.warnMissingTarget(step);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('queues Combat Basics on the first early kill when the timer-based trigger was lost (JRN-4)', () => {
    const kill: GameEvent = { type: 'kill', monsterLevel: 1, rarity: 'common', tier: null, affixes: [], zoneId: 'z', isBoss: false };
    events.emit(kill);
    expect(seen()).toEqual(['combat-basics']);
    expect(service.exportProgress().firstTimeFlags.firstCombat).toBeTrue();
  });

  it('getCurrentTutorialPage gives the id and label of the current tutorial page, null when unmapped or none (fu-152)', fakeAsync(() => {
    expect(service.getCurrentTutorialPage()).toBeNull();
    service.startTutorial('relics-unlock');
    tick(800);
    expect(service.getCurrentTutorialPage()).toEqual({ id: 'relics', label: 'Relics' });
    service.stopActiveTutorial();
    service.startTutorial('set-items-first');
    tick(800);
    expect(service.getCurrentTutorialPage()).toEqual({ id: 'sets', label: 'Item Sets' });
    service.stopActiveTutorial();
    service.startTutorial('combat-basics');
    expect(service.getCurrentTutorialPage()).toBeNull();
  }));

  it('navigateToTutorialPage re-emits the page navigation for the current tutorial (fu-152)', fakeAsync(() => {
    const pages: string[] = [];
    service.getPageNavigation().subscribe(p => pages.push(p));
    service.navigateToTutorialPage();
    expect(pages).toEqual([]);
    service.startTutorial('smithing-unlock');
    tick(800);
    expect(pages).toEqual(['smithing']);
    service.navigateToTutorialPage();
    expect(pages).toEqual(['smithing', 'smithing']);
  }));

  it('does not queue Combat Basics for a high-level kill or once it has run', () => {
    events.emit({ type: 'kill', monsterLevel: 40, rarity: 'common', tier: null, affixes: [], zoneId: 'z', isBoss: false });
    expect(seen()).not.toContain('combat-basics');
    service.markFirstTime('firstCombat');
    events.emit({ type: 'kill', monsterLevel: 1, rarity: 'common', tier: null, affixes: [], zoneId: 'z', isBoss: false });
    expect(seen()).not.toContain('combat-basics');
  });
});
