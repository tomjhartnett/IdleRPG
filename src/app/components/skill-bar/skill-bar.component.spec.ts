import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { CombatManagerService } from '../../services/combat-manager.service';
import { PlayerManagementService } from '../../services/player-management.service';
import { fixedClock, FIXED_NOW } from '../../testing/fixed-clock';
import { SkillBarComponent, SkillSlot } from './skill-bar.component';

describe('SkillBarComponent', () => {
  const engine: any = {
    elapsed: 10,
    mana: 5,
    abilities: [
      { id: 'fireball', name: 'Fireball', manaCost: 8, cooldownSeconds: 6, effects: [{ kind: 'damage', amount: 1 }] },
      { id: 'healing_touch', name: 'Healing Touch', manaCost: 4, cooldownSeconds: 15, effects: [{ kind: 'heal', amount: 1 }] },
      { id: 'arcane_intellect', name: 'Arcane Intellect', manaCost: 0, cooldownSeconds: 0, passive: true }
    ],
    abilityReadyAt: { fireball: 13, healing_touch: 0 }
  };
  const combat: any = { engine, recentAbilityEvents: [{ type: 'ability', id: 'healing_touch', timestamp: FIXED_NOW.getTime() }] };

  beforeEach(() => fixedClock.install());
  afterEach(() => fixedClock.uninstall());
  const players: any = { skillsUnlocked: true, fightAbilitySetup: () => ({ abilities: [] }) };

  it('shows active skills with cooldown, mana and cast state, and hides passives', () => {
    combat.recentAbilityEvents[0].timestamp = Date.now(); // stamp at test time: the flash lasts 450ms
    const slots = new SkillBarComponent(combat, players).slots;
    expect(slots.map(s => s.id)).toEqual(['fireball', 'healing_touch']);
    const fireball = slots[0] as SkillSlot;
    expect(fireball.remaining).toBeCloseTo(3, 5);
    expect(fireball.sweep).toBeCloseTo(0.5, 5);
    expect(fireball.affordable).toBeFalse();
    expect(slots[1].remaining).toBe(0);
    expect(slots[1].justCast).toBeTrue();
  });

  it('draws a conic sweep only while cooling down', () => {
    const bar = new SkillBarComponent(combat, players);
    expect(bar.sweepStyle({ sweep: 0 } as SkillSlot)).toBe('none');
    expect(bar.sweepStyle({ sweep: 0.5 } as SkillSlot)).toContain('180deg');
  });

  describe('tip focus', () => {
    const slot = { id: 'fireball', name: 'Fireball', manaCost: 8, cooldown: 6, affordable: true } as SkillSlot;
    const evFor = (focusVisible: boolean): any => ({
      target: { matches: () => focusVisible },
      currentTarget: { getBoundingClientRect: () => ({ left: 200, width: 40, top: 300 }) }
    });
    const bar = () => new SkillBarComponent(combat, { ...players, showTooltip: false } as any);

    it('does not show the tip on focus without :focus-visible', () => {
      const b = bar();
      b.onSlotFocus(slot, evFor(false));
      expect(b.tip).toBeNull();
    });

    it('shows the tip on keyboard focus', () => {
      const b = bar();
      b.onSlotFocus(slot, evFor(true));
      expect(b.tip).not.toBeNull();
    });

    it('hides the tip on window blur', () => {
      const b = bar();
      b.showTip(slot, evFor(true));
      expect(b.tip).not.toBeNull();
      b.onWindowBlur();
      expect(b.tip).toBeNull();
    });

    it('ignores the refocus after window blur until the next key or pointer press', () => {
      const b = bar();
      b.onUserInput();
      b.onWindowBlur();
      b.onSlotFocus(slot, evFor(true));
      expect(b.tip).toBeNull();
      b.onUserInput();
      b.onSlotFocus(slot, evFor(true));
      expect(b.tip).not.toBeNull();
    });
  });
});

describe('SkillBarComponent OnPush', () => {
  const spec = { id: 'fireball', name: 'Fireball', manaCost: 8, cooldownSeconds: 6, effects: [{ kind: 'damage', amount: 1 }] };
  let engine: any;
  let fixture: ComponentFixture<SkillBarComponent>;

  beforeEach(async () => {
    engine = { elapsed: 10, mana: 20, abilities: [spec], abilityReadyAt: { fireball: 16 } };
    const combat: any = { engine, recentAbilityEvents: [] };
    const players: any = { skillsUnlocked: true, fightAbilitySetup: () => ({ abilities: [] }) };
    await TestBed.configureTestingModule({
      declarations: [SkillBarComponent],
      imports: [CommonModule],
      providers: [{ provide: CombatManagerService, useValue: combat }, { provide: PlayerManagementService, useValue: players }]
    }).compileComponents();
    fixture = TestBed.createComponent(SkillBarComponent);
    fixture.detectChanges();
  });

  it('shows the cooldown countdown as engine time advances', () => {
    const cd = () => fixture.nativeElement.querySelector('.cd')?.textContent?.trim();
    expect(cd()).toBe('6');
    engine.elapsed = 13;
    fixture.detectChanges();
    expect(cd()).toBe('3');
  });

  it('keeps slots square in one row, shrinking with the space', () => {
    engine.abilities = ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ ...spec, id, name: id }));
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    host.style.display = 'block';
    const bar = host.querySelector('.skill-bar') as HTMLElement;
    const skills = () => Array.from(host.querySelectorAll('.skill')) as HTMLElement[];
    expect(skills().length).toBe(6);
    host.style.width = '120px';
    expect(getComputedStyle(bar).flexWrap).toBe('nowrap');
    for (const s of skills()) {
      const r = s.getBoundingClientRect();
      expect(Math.abs(r.width - r.height)).toBeLessThan(0.5);
      expect(r.width).toBeLessThan(28);
    }
    host.style.width = '400px';
    for (const s of skills()) {
      const r = s.getBoundingClientRect();
      expect(r.width).toBe(28);
      expect(r.height).toBe(28);
    }
  });

  it('shows the dim state when mana runs short', () => {
    const skill = () => fixture.nativeElement.querySelector('.skill') as HTMLElement;
    expect(skill().classList.contains('no-mana')).toBeFalse();
    engine.mana = 1;
    fixture.detectChanges();
    expect(skill().classList.contains('no-mana')).toBeTrue();
  });
});

describe('SkillBarComponent gate', () => {
  it('is hidden until the Skills unlock', () => {
    const combat: any = { engine: null, recentAbilityEvents: [] };
    const spec = { id: 'fireball', name: 'Fireball', manaCost: 8, cooldownSeconds: 6, effects: [{ kind: 'damage', amount: 1 }] };
    const players: any = { skillsUnlocked: false, fightAbilitySetup: () => ({ abilities: [spec] }) };
    expect(new SkillBarComponent(combat, players).slots).toEqual([]);
    players.skillsUnlocked = true;
    expect(new SkillBarComponent(combat, players).slots.length).toBe(1);
  });

  it('shows the empty hint only when unlocked with nothing equipped', () => {
    const combat: any = { engine: null, recentAbilityEvents: [] };
    const players: any = { skillsUnlocked: false, fightAbilitySetup: () => ({ abilities: [] }) };
    expect(new SkillBarComponent(combat, players).showEmptyHint).toBeFalse();
    players.skillsUnlocked = true;
    expect(new SkillBarComponent(combat, players).showEmptyHint).toBeTrue();
  });
});
