import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { PlayerBestiaryComponent } from './player-bestiary.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { ALL_ZONES } from '../../engine/zones';

@Component({
  selector: 'app-bestiary-host',
  template: '<app-player-bestiary></app-player-bestiary>',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class HostComponent {}

describe('PlayerBestiaryComponent', () => {
  let fixture: ComponentFixture<PlayerBestiaryComponent>;
  let pmsRef: any;

  function setup(level: number, firstClears: number[] = [], kills: Record<string, number> = { 'Timber Wolf': 3 }) {
    const pms: any = { bestiary: {}, bestiaryKillCount: 0, highestMonsterLevelKilled: 0, player: { level }, getCreatureKills: (n: string) => kills[n] ?? 0 };
    pmsRef = pms;
    const cms: any = { bossFirstClears: firstClears, bossesClearedThisRun: [] };
    TestBed.configureTestingModule({
      declarations: [PlayerBestiaryComponent],
      providers: [
        { provide: PlayerManagementService, useValue: pms },
        { provide: CombatManagerService, useValue: cms }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    });
    fixture = TestBed.createComponent(PlayerBestiaryComponent);
    fixture.detectChanges();
  }

  const root = () => fixture.nativeElement as HTMLElement;

  it('should create', () => {
    setup(1);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('lists every zones.ts creature and boss exactly once', () => {
    setup(1);
    const names = Array.from(root().querySelectorAll('[data-creature]')).map(e => e.getAttribute('data-creature'));
    const expected = ALL_ZONES.flatMap(z => [...z.creatures, z.boss]);
    expect(names.length).toBe(expected.length);
    expect(new Set(names).size).toBe(expected.length);
    expected.forEach(n => expect(names).toContain(n));
  });

  it('shows discovered creatures by name and undiscovered as ???', () => {
    setup(1);
    const first = root().querySelector('[data-creature="Timber Wolf"]')!;
    expect(first.textContent).toContain('Timber Wolf');
    expect(first.textContent).toContain('3 kills');
    const later = root().querySelector('[data-creature="Highway Bandit"]')!;
    expect(later.classList).toContain('undiscovered');
    expect(later.textContent).toContain('???');
  });

  it('locks zones beyond the best level and marks the current zone', () => {
    setup(30);
    expect(root().querySelector('[data-zone="greenwood"]')!.classList).not.toContain('locked');
    expect(root().querySelector('[data-zone="mirefen"]')!.classList).toContain('current');
    expect(root().querySelector('[data-zone="ashen"]')!.classList).toContain('locked');
    expect(root().querySelectorAll('.zone-current').length).toBe(1);
  });

  it('shows boss defeated from first clears and the overall count', () => {
    setup(30, [25]);
    const boss = root().querySelector('[data-creature="Gnarlfang the Gnoll Chieftain"]')!;
    expect(boss.classList).toContain('defeated');
    expect(boss.textContent).toContain('Defeated');
    expect(root().querySelector('.bestiary-title')!.textContent).toMatch(/\d+ \/ 66 discovered/);
  });

  it('filters by search text and jumps to a zone', () => {
    setup(1);
    const c = fixture.componentInstance;
    c.search = 'timber';
    fixture.detectChanges();
    expect(root().querySelectorAll('.zone').length).toBe(1);
    expect(root().querySelector('[data-creature="Timber Wolf"]')).toBeTruthy();
    c.search = '';
    c.zoneFilter = 'mirefen';
    fixture.detectChanges();
    expect(root().querySelectorAll('.zone').length).toBe(1);
  });

  it('redraws when kills change through the service (OnPush stale check)', () => {
    // Eager host: host.detectChanges() refreshes only the host, so the OnPush child redraws
    // only if its own ngDoCheck signature compare calls markForCheck.
    const kills: Record<string, number> = { 'Timber Wolf': 3 };
    const pms: any = { bestiary: {}, bestiaryKillCount: 0, highestMonsterLevelKilled: 0, player: { level: 1 }, creatureKills: kills, getCreatureKills: (n: string) => kills[n] ?? 0 };
    const cms: any = { bossFirstClears: [], bossesClearedThisRun: [] };
    TestBed.configureTestingModule({
      declarations: [PlayerBestiaryComponent, HostComponent],
      providers: [
        { provide: PlayerManagementService, useValue: pms },
        { provide: CombatManagerService, useValue: cms }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    });
    const host = TestBed.createComponent(HostComponent);
    host.detectChanges();
    const el = host.nativeElement as HTMLElement;
    expect(el.querySelector('[data-creature="Timber Wolf"]')!.textContent).toContain('3 kills');
    kills['Timber Wolf'] = 7;
    host.detectChanges();
    expect(el.querySelector('[data-creature="Timber Wolf"]')!.textContent).toContain('7 kills');
  });

  it('opens a detail panel and gives portraits alt text', () => {
    setup(1);
    (root().querySelector('[data-creature="Timber Wolf"]') as HTMLElement).click();
    fixture.detectChanges();
    expect(root().querySelector('[data-test="detail"]')!.textContent).toContain('Timber Wolf');
    expect(root().querySelector('[data-creature="Timber Wolf"] img')!.getAttribute('alt')).toBe('Timber Wolf');
    expect(root().querySelector('[data-creature="Highway Bandit"] img')!.getAttribute('alt')).toBe('Undiscovered creature');
  });

  function press(name: string, key: string): KeyboardEvent {
    const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    root().querySelector(`[data-creature="${name}"]`)!.dispatchEvent(ev);
    fixture.detectChanges();
    return ev;
  }

  for (const [kind, name] of [['creature', 'Timber Wolf'], ['boss', 'Gnarlfang the Gnoll Chieftain']]) {
    it(`Space opens the ${kind} card detail and does not scroll`, () => {
      setup(30);
      expect(root().querySelector('[data-test="detail"]')).toBeNull();
      const ev = press(name, ' ');
      expect(ev.defaultPrevented).toBe(true);
      expect(root().querySelector('[data-test="detail"]')!.textContent).toContain(name);
    });

    it(`Enter still opens the ${kind} card detail`, () => {
      setup(30);
      press(name, 'Enter');
      expect(root().querySelector('[data-test="detail"]')!.textContent).toContain(name);
    });
  }
});
