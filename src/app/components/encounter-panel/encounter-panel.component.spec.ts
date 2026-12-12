import { ComponentFixture, TestBed, fakeAsync, tick, discardPeriodicTasks } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { EncounterPanelComponent } from './encounter-panel.component';
import { CombatManagerService } from '../../services/combat-manager.service';
import { EncounterService } from '../../services/encounter.service';

@Component({
  template: `<app-encounter-panel></app-encounter-panel>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class EncounterPanelHostComponent {}

describe('EncounterPanelComponent', () => {
  let fixture: ComponentFixture<EncounterPanelComponent>;
  let combat: any;
  let encounter: any;
  const el = () => fixture.nativeElement as HTMLElement;
  const text = (sel: string) => (el().querySelector(sel)?.textContent ?? '').replace(/\s+/g, ' ').trim();

  beforeEach(async () => {
    combat = {
      _currentMonster: { name: 'Banshee', level: 12.4, rarity: 'Rare' },
      rareSpawn: null,
      goblinSecondsLeft: null,
      currentEncounter: { tier: 'Strong', danger: 'Even', lootMultiplier: 1.25, affixes: [] }
    };
    encounter = {
      policy: 'Balanced',
      isRecovering: false,
      deathStreak: 0,
      setPolicy: jasmine.createSpy('setPolicy')
    };
    await TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [EncounterPanelComponent, EncounterPanelHostComponent],
      providers: [
        { provide: CombatManagerService, useValue: combat },
        { provide: EncounterService, useValue: encounter }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(EncounterPanelComponent);
  });

  it('shows the enemy level label, tier, odds and item quality for a normal fight', () => {
    fixture.detectChanges();
    expect(el().querySelector('.encounter-identity .field-label')!.textContent).toContain('Enemy level');
    expect(text('.tier-badge')).toBe('Strong');
    expect(text('.monster-name')).toBe('Banshee');
    expect(text('.monster-meta')).toContain('Lv 12');
    expect(text('.monster-meta')).toContain('Rare');
    expect(el().querySelector('.encounter-rating .field-label')!.textContent).toContain('Your odds');
    expect(text('.danger-chip')).toBe('Even');
    expect(el().querySelector('.danger-chip')!.classList).toContain('danger-even');
    expect(text('.loot-chip')).toBe('Item quality +25%');
    expect(el().querySelector('.danger-icon')).toBeNull();
  });

  it('flags a dangerous fight with the icon and hides item quality at baseline', () => {
    combat.currentEncounter = { tier: 'Elite', danger: 'Dangerous', lootMultiplier: 1, affixes: [] };
    fixture.detectChanges();
    expect(text('.danger-chip')).toBe('Dangerous');
    expect(el().querySelector('.danger-chip')!.classList).toContain('danger-high');
    expect(el().querySelector('.danger-icon')).not.toBeNull();
    expect(el().querySelector('.loot-chip')).toBeNull();
  });

  it('shows a negative item quality for an easy fight and the rare spawn tag', () => {
    combat.currentEncounter = { tier: 'Weak', danger: 'Favored', lootMultiplier: 0.8, affixes: [] };
    combat.rareSpawn = 'goblin';
    combat.goblinSecondsLeft = 4.25;
    fixture.detectChanges();
    expect(text('.loot-chip')).toBe('Item quality -20%');
    expect(el().querySelector('.danger-chip')!.classList).toContain('danger-favored');
    expect(text('.rare-tag')).toContain('RARE SPAWN');
    expect(text('.rare-tag')).toContain('escapes in');
  });

  it('shows no encounter header without an encounter, and the recovery notice after losses', () => {
    combat.currentEncounter = null;
    encounter.isRecovering = true;
    encounter.deathStreak = 3;
    fixture.detectChanges();
    expect(el().querySelector('.encounter-header')).toBeNull();
    expect(text('.recovery-notice')).toContain('after 3 losses');
  });

  it('marks the active risk policy and sets a new one on click', () => {
    fixture.detectChanges();
    const buttons = Array.from(el().querySelectorAll('.risk-option')) as HTMLButtonElement[];
    expect(buttons.length).toBe(4);
    expect(el().querySelector('.risk-option.active')!.textContent!.trim()).toBe('Balanced');
    buttons.find(b => b.textContent!.trim() === 'Safe')!.click();
    expect(encounter.setPolicy).toHaveBeenCalledWith('Safe');
  });

  it('redraws when the combat state changes (OnPush stale check)', fakeAsync(() => {
    // The OnPush panel sits under an Eager host, so host.detectChanges() only redraws it if it was marked.
    const host = TestBed.createComponent(EncounterPanelHostComponent);
    const hostText = (sel: string) => (host.nativeElement.querySelector(sel)?.textContent ?? '').replace(/\s+/g, ' ').trim();
    host.detectChanges();
    expect(hostText('.monster-name')).toBe('Banshee');
    combat._currentMonster = { name: 'Wraith', level: 20, rarity: 'Epic' };
    combat.currentEncounter = { tier: 'Nemesis', danger: 'Dangerous', lootMultiplier: 2, affixes: [] };
    // Drive the ngDoCheck path: the host pass runs the panel's ngDoCheck, which marks it, so it redraws.
    host.detectChanges();
    expect(hostText('.monster-name')).toBe('Wraith');
    expect(hostText('.danger-chip')).toBe('Dangerous');
    host.destroy();
    discardPeriodicTasks();
  }));

  it('redraws on the shared display tick with no host check (timer path)', fakeAsync(() => {
    const host = TestBed.createComponent(EncounterPanelHostComponent);
    const hostText = (sel: string) => (host.nativeElement.querySelector(sel)?.textContent ?? '').replace(/\s+/g, ' ').trim();
    host.detectChanges();
    expect(hostText('.monster-name')).toBe('Banshee');
    combat._currentMonster = { name: 'Wraith', level: 20, rarity: 'Epic' };
    // No host.detectChanges(): only the panel's own subscription to the tick can refresh the view.
    tick(250);
    expect(hostText('.monster-name')).toBe('Wraith');
    host.destroy();
    discardPeriodicTasks();
  }));
});
