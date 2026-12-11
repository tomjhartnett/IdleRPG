import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { GoalContext, NextGoalComponent, pickNextGoal } from './next-goal.component';
import { BountyService } from '../../services/bounty.service';
import { PlayerManagementService } from '../../services/player-management.service';
import { FeatureUnlockService } from '../../services/feature-unlock.service';
import { generateBounty } from '../../models/bounty.model';

describe('pickNextGoal priority', () => {
  const done = () => { const b = generateBounty({ level: 5, kind: 'bossClear' }); b.progress = 1; return b; };
  const base: GoalContext = {
    level: 1, claimable: null, canReforge: false, researchAffordable: false,
    nextUnlock: { name: 'Smithing', level: 50 }, closestBounty: generateBounty({ level: 1, kind: 'kills' }),
  };

  it('claimable bounty wins over everything', () => {
    const g = pickNextGoal({ ...base, level: 24, claimable: done(), canReforge: true, researchAffordable: true });
    expect(g!.page).toBe('journal');
    expect(g!.text).toContain('Claim');
  });

  it('boss gate next', () => {
    const g = pickNextGoal({ ...base, level: 20, canReforge: true });
    expect(g!.text).toBe('Boss in 5 levels: Gnarlfang the Gnoll Chieftain');
  });

  it('then reforge, research, unlock, closest bounty', () => {
    expect(pickNextGoal({ ...base, canReforge: true, researchAffordable: true })!.page).toBe('smithing');
    expect(pickNextGoal({ ...base, researchAffordable: true })!.page).toBe('research');
    expect(pickNextGoal(base)!.text).toContain('Smithing');
    expect(pickNextGoal({ ...base, nextUnlock: null })!.page).toBe('journal');
    expect(pickNextGoal({ ...base, nextUnlock: null, closestBounty: null })).toBeNull();
  });
});

describe('NextGoalComponent chip clamp (fu-213)', () => {
  const HEADER_PX = 64;
  const texts = [
    'Claim bounty (99 ready): Win 5 Strong or harder encounters',
    'Claim bounty (99 ready): Win 5 Strong or harder encounters without taking damage from any boss in a single run of the dungeon',
  ];

  const render = (text: string) => {
    TestBed.configureTestingModule({
      declarations: [NextGoalComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: BountyService, useValue: { changed$: new Subject<void>(), all: [], claimable: [] } },
        { provide: PlayerManagementService, useValue: { player: { level: 1 } } },
        { provide: FeatureUnlockService, useValue: { getUnlocks: () => of(null) } },
      ],
    });
    const fixture = TestBed.createComponent(NextGoalComponent);
    fixture.componentInstance.refresh = () => {};
    fixture.componentInstance.goal = { text, page: 'journal', icon: 'emoji_events' };
    // narrow slot like a small header: forces wrapping
    const slot = document.createElement('div');
    slot.style.cssText = `width: 260px; height: ${HEADER_PX}px;`;
    slot.appendChild(fixture.nativeElement);
    document.body.appendChild(slot);
    fixture.detectChanges();
    return { fixture, slot };
  };

  texts.forEach(text => {
    it(`clamps to 3 lines and stays inside the 64px header: ${text.length} chars`, () => {
      const { fixture, slot } = render(text);
      try {
        const chip = fixture.nativeElement.querySelector('.next-goal') as HTMLElement;
        const label = fixture.nativeElement.querySelector('.goal-text') as HTMLElement;
        expect(getComputedStyle(label).getPropertyValue('-webkit-line-clamp')).toBe('3');
        expect(chip.getBoundingClientRect().height).toBeLessThanOrEqual(HEADER_PX);
        if (text.length > 100) expect(label.scrollHeight).toBeGreaterThan(label.clientHeight); // really cut
      } finally {
        fixture.destroy();
        slot.remove();
      }
    });
  });
});

describe('NextGoalComponent errors (fu-249)', () => {
  it('does not swallow an error thrown by canUpgradeWeapon', () => {
    const player: any = { player: { level: 1 } };
    Object.defineProperty(player, 'canUpgradeWeapon', { get: () => { throw new Error('boom'); } });
    TestBed.configureTestingModule({
      declarations: [NextGoalComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: BountyService, useValue: { changed$: new Subject<void>(), all: [], claimable: [] } },
        { provide: PlayerManagementService, useValue: player },
        { provide: FeatureUnlockService, useValue: { getUnlocks: () => of(null), isUnlocked: () => true } },
      ],
    });
    const comp = TestBed.createComponent(NextGoalComponent).componentInstance;
    expect(() => comp.context()).toThrowError('boom');
  });
});
