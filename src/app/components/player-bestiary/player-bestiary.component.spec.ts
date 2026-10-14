import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { PlayerBestiaryComponent } from './player-bestiary.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { ALL_ZONES } from '../../engine/zones';

describe('PlayerBestiaryComponent', () => {
  let fixture: ComponentFixture<PlayerBestiaryComponent>;

  function setup(level: number, firstClears: number[] = [], kills: Record<string, number> = { 'Timber Wolf': 3 }) {
    const pms: any = { bestiary: {}, bestiaryKillCount: 0, highestMonsterLevelKilled: 0, player: { level }, getCreatureKills: (n: string) => kills[n] ?? 0 };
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
});
