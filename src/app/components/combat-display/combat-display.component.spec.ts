import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA, SimpleChange } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CombatDisplayComponent } from './combat-display.component';
import { FloatingTextComponent } from '../combat-fx/floating-text/floating-text.component';
import { FxBannerComponent } from '../combat-fx/fx-banner/fx-banner.component';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';

describe('CombatDisplayComponent', () => {
  let fixture: ComponentFixture<CombatDisplayComponent>;
  let c: CombatDisplayComponent;
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [CombatDisplayComponent, FloatingTextComponent, FxBannerComponent, CompactNumberPipe],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(CombatDisplayComponent);
    c = fixture.componentInstance;
    c.monsterName = 'Banshee';
    c.playerMaxHP = 100; c.playerCurrentHP = 50; c.monsterMaxHP = 10; c.monsterCurrentHP = 10;
  });

  it('renders the fighting phase with portraits, no overlay', () => {
    c.phase = 'fighting';
    fixture.detectChanges();
    expect(el().querySelector('.recovering-overlay')).toBeNull();
    expect(el().querySelector('.monster-section img.portrait')!.getAttribute('src')).toContain('crt_banshee');
    expect(el().querySelector('.player-section img.portrait')!.getAttribute('src')).toContain('hero_warrior');
  });

  it('renders the recovering overlay with a countdown', () => {
    c.phase = 'recovering'; c.recoveryRemaining = 2.4;
    fixture.detectChanges();
    expect(el().querySelector('.recovering-overlay')!.textContent).toContain('2s');
  });

  it('names the killer and resume countdown in the overlay', () => {
    c.phase = 'recovering'; c.recoveryRemaining = 2;
    fixture.detectChanges();
    const txt = el().querySelector('.recovering-overlay')!.textContent!;
    expect(txt).toContain('Defeated by Banshee');
    expect(txt).toContain('Resuming in');
  });

  it('Skip button emits retryClicked', () => {
    c.phase = 'recovering'; c.recoveryRemaining = 2;
    let n = 0; c.retryClicked.subscribe(() => n++);
    fixture.detectChanges();
    (el().querySelector('.recovering-overlay .skip-btn') as HTMLButtonElement).click();
    expect(n).toBe(1);
  });

  it('renders the boss gate banner and boss frame', () => {
    c.isBossGated = true; c.gateBossName = 'Gnarlfang'; c.gateLevel = 25; c.monsterRarity = 'Boss';
    fixture.detectChanges();
    expect(el().querySelector('.gate-banner')!.textContent).toContain('defeat Gnarlfang to pass level 25');
    expect(el().querySelector('.monster-section.boss')).not.toBeNull();
    expect(el().querySelector('.boss-plate')).not.toBeNull();
  });

  it('shows the selected title under the hero name', () => {
    fixture.detectChanges();
    expect(el().querySelector('[data-test="hero-title"]')).toBeNull();
    c.title = 'Slayer of Gnolls';
    fixture.detectChanges();
    expect(el().querySelector('[data-test="hero-title"]')!.textContent).toContain('Slayer of Gnolls');
  });

  it('logs new events once and shows a level-up banner', () => {
    const ev = [{ source: 'monster', damage: 118, wasCrit: true }];
    c.events = ev;
    fixture.detectChanges();
    fixture.detectChanges();
    expect(c.log).toEqual(['You hit Banshee for 118 (crit)']);
    c.playerLevel = 5; c.ngOnChanges({ playerLevel: new SimpleChange(0, 5, true) });
    c.playerLevel = 6; c.ngOnChanges({ playerLevel: new SimpleChange(5, 6, false) });
    fixture.detectChanges();
    expect(el().querySelector('app-fx-banner')!.textContent).toContain('Level 6!');
    c.ngOnDestroy();
  });

  it('renders the log newest line first (column-reverse keeps it pinned to the bottom) and dims older lines', () => {
    c.phase = 'fighting';
    c.log = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9'];
    fixture.detectChanges();
    const lines = Array.from(el().querySelectorAll('.combat-log li')).map(li => li.textContent!.trim());
    expect(lines).toEqual(['l9', 'l8', 'l7', 'l6', 'l5', 'l4', 'l3', 'l2']);
    expect(el().querySelectorAll('.combat-log li.old').length).toBe(4);
    expect(el().querySelector('.combat-log li.old')!.textContent!.trim()).toBe('l5');
  });

  it('keeps names in a fixed header block so the portrait never moves', () => {
    c.phase = 'fighting'; c.monsterRarity = 'Boss';
    fixture.detectChanges();
    expect(el().querySelector('.monster-section .section-head .boss-plate')).not.toBeNull();
    expect(el().querySelector('.player-section .section-head .name')).not.toBeNull();
  });
});
