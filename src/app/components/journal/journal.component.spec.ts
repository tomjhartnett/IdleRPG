import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { JournalComponent } from './journal.component';
import { BountyService } from '../../services/bounty.service';
import { AchievementService } from '../../services/achievement.service';
import { RecordsService } from '../../services/records.service';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';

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
      declarations: [JournalComponent, CompactNumberPipe],
      providers: [
        { provide: BountyService, useValue: bounties },
        { provide: AchievementService, useValue: achievements },
        { provide: RecordsService, useValue: records }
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
});
