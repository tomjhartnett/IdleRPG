import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { AchievementToastComponent } from './achievement-toast.component';
import { AchievementService } from '../../services/achievement.service';
import { GameEventsService } from '../../services/game-events.service';
import { Achievement } from '../../models/achievement.model';

describe('AchievementToastComponent (OnPush rendering)', () => {
  const ach: Achievement = {
    id: 'a1', name: 'Slayer', description: 'd', title: 'The Slayer', stat: 's', target: 1,
    reward: { skillPoints: 2, gold: 0, credits: 0 },
  };
  let unlocked$: Subject<Achievement>;
  let events$: Subject<any>;

  beforeEach(async () => {
    unlocked$ = new Subject<Achievement>();
    events$ = new Subject<any>();
    await TestBed.configureTestingModule({
      declarations: [AchievementToastComponent],
      providers: [
        { provide: AchievementService, useValue: { unlockedNow$: unlocked$.asObservable() } },
        { provide: GameEventsService, useValue: { events$: events$.asObservable() } },
      ],
    }).compileComponents();
  });

  it('shows an unlocked achievement, announces it, and removes it on timeout', fakeAsync(() => {
    const fixture = TestBed.createComponent(AchievementToastComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.toast')).toBeNull();

    unlocked$.next(ach);
    fixture.detectChanges();
    expect(el.querySelector('.t-name')?.textContent).toContain('Slayer');
    expect(el.querySelector('.t-sub')?.textContent).toContain('The Slayer');
    expect(el.querySelector('[data-test="sr-announcer"]')?.textContent).toContain('Achievement unlocked: Slayer');

    tick(5000);
    fixture.detectChanges();
    expect(el.querySelector('.toast')).toBeNull();
  }));

  it('removes the toast when clicked', fakeAsync(() => {
    const fixture = TestBed.createComponent(AchievementToastComponent);
    fixture.detectChanges();
    unlocked$.next(ach);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.toast') as HTMLElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.toast')).toBeNull();
    tick(5000);
  }));

  it('updates the screen reader text on a level-up event', () => {
    const fixture = TestBed.createComponent(AchievementToastComponent);
    fixture.detectChanges();
    events$.next({ type: 'levelUp', level: 7 });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-test="sr-announcer"]').textContent).toContain('level 7');
  });
});
