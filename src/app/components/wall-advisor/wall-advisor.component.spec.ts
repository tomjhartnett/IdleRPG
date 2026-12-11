import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { WallAdvisorComponent } from './wall-advisor.component';
import { WallAdvice, WallAdvisorService } from '../../services/wall-advisor.service';
import { EncounterService } from '../../services/encounter.service';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { MONSTER_AFFIXES } from '../../models/monster-affix.model';

const ADVICE: WallAdvice = {
  gateLevel: 10, bossName: 'Gravelord', attempts: 3, deathCause: 'boss',
  cause: { monsterDps: 120, playerEhp: 800, counterAffixes: [MONSTER_AFFIXES.armored.counters] },
  options: [
    { kind: 'reforge', label: 'Reforge into Steel', detail: 'More DPS', score: 50 },
    { kind: 'research', label: 'Research X', detail: 'd', score: 12 },
    { kind: 'smithing', label: 'Reinforce your Head', detail: 'd', score: 8 },
    { kind: 'safer-policy', label: 'Switch to the Safe policy', detail: 'd', score: 8 }
  ]
};

describe('WallAdvisorComponent', () => {
  let fixture: ComponentFixture<WallAdvisorComponent>;
  let c: WallAdvisorComponent;
  let advice$: BehaviorSubject<WallAdvice | null>;
  let advisor: any;
  let encounters: jasmine.SpyObj<EncounterService>;

  beforeEach(async () => {
    advice$ = new BehaviorSubject<WallAdvice | null>(null);
    advisor = { advice$, clear: jasmine.createSpy('clear').and.callFake(() => advice$.next(null)) };
    encounters = jasmine.createSpyObj('EncounterService', ['setPolicy']);
    await TestBed.configureTestingModule({
      declarations: [WallAdvisorComponent, CompactNumberPipe],
      providers: [
        { provide: WallAdvisorService, useValue: advisor },
        { provide: EncounterService, useValue: encounters }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(WallAdvisorComponent);
    c = fixture.componentInstance;
    fixture.detectChanges();
  });

  const el = () => fixture.nativeElement as HTMLElement;

  it('is hidden without advice', () => {
    expect(el().querySelector('[data-test="advisor"]')).toBeNull();
  });

  it('shows gate, boss, attempts, cause and affix icon', () => {
    advice$.next(ADVICE);
    fixture.detectChanges();
    const t = el().textContent ?? '';
    expect(t).toContain('level 10');
    expect(t).toContain(c.gateBossName(ADVICE)); // boss comes from the gate level, not advice.bossName
    expect(t).toContain('3 times');
    expect(t).toContain('What beat you');
    expect(t).toContain(MONSTER_AFFIXES.armored.counters);
    expect(el().querySelector('.counters img')?.getAttribute('src')).toBe('assets/gen/ui/afx_armored.webp');
    expect(el().querySelectorAll('.opt-btn').length).toBe(4);
  });

  it('reforge opens the rebirth panel', () => {
    advice$.next(ADVICE);
    fixture.detectChanges();
    c.rebirthPreview = { open: jasmine.createSpy('open') } as any;
    c.act(ADVICE.options[0]);
    expect(c.rebirthPreview!.open).toHaveBeenCalled();
  });

  it('research and smithing navigate', () => {
    const pages: string[] = [];
    c.navigate.subscribe(p => pages.push(p));
    c.act(ADVICE.options[1]);
    c.act(ADVICE.options[2]);
    expect(pages).toEqual(['research', 'smithing']);
  });

  it('skills and relic advice open their pages', () => {
    const pages: string[] = [];
    c.navigate.subscribe(p => pages.push(p));
    c.act({ kind: 'skills', label: '', detail: '', score: 1 });
    c.act({ kind: 'relic', label: '', detail: '', score: 1 });
    expect(pages).toEqual(['skills', 'relics']);
  });

  it('safer policy sets Safe and clears the card', () => {
    advice$.next(ADVICE);
    c.act(ADVICE.options[3]);
    expect(encounters.setPolicy).toHaveBeenCalledWith('Safe');
    expect(advisor.clear).toHaveBeenCalled();
  });

  it('can be dismissed', () => {
    advice$.next(ADVICE);
    fixture.detectChanges();
    (el().querySelector('.dismiss') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(advisor.clear).toHaveBeenCalled();
    expect(el().querySelector('[data-test="advisor"]')).toBeNull();
  });

  it('names the gate boss, not the current monster', () => {
    advice$.next({ ...ADVICE, bossName: 'Twisted Crocolisk of Fortitude', gateLevel: 25 });
    fixture.detectChanges();
    const txt = fixture.nativeElement.querySelector('.adv-sub').textContent;
    expect(txt).not.toContain('Crocolisk');
    expect(txt).toContain(c.gateBossName(ADVICE as any).length ? c.gateBossName({ ...ADVICE, gateLevel: 25 }) : '');
  });

  it('is not absolutely or fixed positioned when shown (flows in layout, never overlays the panel)', () => {
    advice$.next(ADVICE);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    document.body.appendChild(host);
    try {
      const hostPos = getComputedStyle(host).position;
      const cardPos = getComputedStyle(host.querySelector('[data-test="advisor"]') as HTMLElement).position;
      expect(['absolute', 'fixed']).not.toContain(hostPos);
      expect(['absolute', 'fixed']).not.toContain(cardPos);
    } finally {
      host.remove();
    }
  });
});
