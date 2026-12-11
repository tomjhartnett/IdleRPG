import { AudioService } from '../../services/audio.service';
import { createAudioServiceMock } from '../../testing/mock-services';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { By } from '@angular/platform-browser';
import { BehaviorSubject, Subject } from 'rxjs';
import { JournalComponent } from './journal.component';
import { BountyService } from '../../services/bounty.service';
import { AchievementService } from '../../services/achievement.service';
import { RecordsService } from '../../services/records.service';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';

@Component({
  template: `<app-journal></app-journal>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class StaleCheckHostComponent {}

describe('JournalComponent records and titles', () => {
  let fixture: ComponentFixture<JournalComponent>;
  let c: JournalComponent;
  let records: any;
  let achievements: any;

  beforeEach(async () => {
    records = { highestLevel: 12, highestReforgeRank: 2, longestWinStreak: 30, totalKills: 1500, playSeconds: 3725, bestBossSeconds: { 20: 90, 10: 45 } };
    achievements = {
      achievements: [], unlockedCount: 0, selectedTitle: 'Slayer',
      availableTitles: () => ['Slayer', 'Hoarder'],
      setTitle: jasmine.createSpy('setTitle').and.returnValue(true),
      isUnlocked: () => false, progress: () => 0, changed$: new BehaviorSubject<void>(undefined)
    };
    const bounties = { all: [], claimableCount: 0, fill: () => {}, msUntilRefresh: () => 1000 };
    await TestBed.configureTestingModule({
      declarations: [JournalComponent, CompactNumberPipe, StaleCheckHostComponent],
      providers: [
        { provide: BountyService, useValue: bounties },
        { provide: AchievementService, useValue: achievements },
        { provide: RecordsService, useValue: records },
        { provide: AudioService, useValue: createAudioServiceMock() }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(JournalComponent);
    c = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('formats times', () => {
    expect(c.fmtTime(45)).toBe('45s');
    expect(c.fmtTime(90)).toBe('1m 30s');
    expect(c.fmtTime(3725)).toBe('1h 02m 05s');
  });

  it('sorts boss times by level', () => {
    expect(c.bossTimes.map(b => b.level)).toEqual([10, 20]);
  });

  it('renders the Records tab', () => {
    c.tab = 'records';
    fixture.detectChanges();
    const t = (fixture.nativeElement as HTMLElement).querySelector('[data-test="records"]')!.textContent!;
    expect(t).toContain('Highest level');
    expect(t).toContain('1h 02m 05s');
    expect(t).toContain('Level 10 boss');
    expect(t).toContain('45s');
  });

  it('redraws the Records tab when a record changes through the service (OnPush stale check)', () => {
    const changed$ = new Subject<void>();
    records.changed$ = changed$;
    const fx = TestBed.createComponent(StaleCheckHostComponent);
    fx.debugElement.query(By.directive(JournalComponent)).componentInstance.tab = 'records';
    fx.detectChanges();
    const text = () => (fx.nativeElement as HTMLElement).querySelector('[data-test="records"]')!.textContent!;
    expect(text()).toContain('1h 02m 05s');
    records.playSeconds = 7325;
    changed$.next();
    fx.detectChanges();
    expect(text()).toContain('2h 02m 05s');
    fx.destroy();
  });

  it('title picker lists titles and sets the choice', () => {
    c.tab = 'achievements';
    fixture.detectChanges();
    const btns = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.tp-btn')) as HTMLButtonElement[];
    expect(btns.map(b => b.textContent!.trim())).toEqual(['None', 'Slayer', 'Hoarder']);
    expect(btns[1].classList).toContain('active');
    btns[2].click();
    expect(achievements.setTitle).toHaveBeenCalledWith('Hoarder');
    btns[0].click();
    expect(achievements.setTitle).toHaveBeenCalledWith(null);
  });

  it('shows an achievement reward line and filters locked', () => {
    const a1: any = { id: 'a', name: 'A', description: 'd', title: 'T', stat: 's', target: 5, reward: { skillPoints: 1, gold: 500, credits: 0 } };
    const a2: any = { id: 'b', name: 'B', description: 'd', title: 'U', stat: 's', target: 1, reward: { skillPoints: 0, gold: 50, credits: 0 } };
    achievements.achievements = [a1, a2];
    achievements.isUnlocked = (a: any) => a.id === 'b';
    c.tab = 'achievements';
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.ach').length).toBe(2);
    expect(c.achReward(a1)).toBe('1 skill point, 500 gold');
    expect(el.textContent).toContain('Reward: 1 skill point');
    c.achFilter = 'locked';
    fixture.detectChanges();
    expect(el.querySelectorAll('.ach').length).toBe(1);
    expect(c.filteredAchievements[0].id).toBe('a');
  });

  it('claim fires the bounty cue', () => {
    const audio = TestBed.inject(AudioService) as jasmine.SpyObj<AudioService>;
    (c as any).audio = audio;
    const b: any = { id: 'x', kind: 'kill', description: 'Slay', target: 5, progress: 10, daily: false, reward: { gold: 50, credits: 0, setTokens: 0, relicExp: 0 } };
    (c.bounties as any).claim = jasmine.createSpy('claim').and.returnValue(true);
    c.claim(b);
    expect(audio.cue).toHaveBeenCalledWith('bounty');
  });

  it('claim gives visible feedback', () => {
    const b: any = { id: 'x', kind: 'kill', description: 'Slay', target: 5, progress: 10, daily: false, reward: { gold: 50, credits: 0, setTokens: 0, relicExp: 0 } };
    (c.bounties as any).claim = jasmine.createSpy('claim').and.returnValue(true);
    c.claim(b);
    expect(c.feedback).toContain('Claimed 2 tiers');
    expect(c.feedback).toContain('gold');
  });
});
