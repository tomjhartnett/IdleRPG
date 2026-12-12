import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component, DoCheck, Input, NO_ERRORS_SCHEMA } from '@angular/core';
import { By } from '@angular/platform-browser';
import { CombatPageComponent } from './combat-page.component';
import { CombatManagerService } from '../../services/combat-manager.service';
import { PlayerManagementService } from '../../services/player-management.service';
import { Player, Monster } from '../../models/entity.model';
import { Weapon } from '../../models/item.model';
import { AudioService } from '../../services/audio.service';
import { SaveSlotManagerService } from '../../services/save-slot-manager.service';
import { InventorySet } from '../../models/inventory-set.model';
import { createCombatManagerServiceMock, createPlayerManagementServiceMock } from '../../testing/mock-services';

describe('CombatPageComponent', () => {
  let component: CombatPageComponent;
  let fixture: ComponentFixture<CombatPageComponent>;
  let mockCombatService: jasmine.SpyObj<CombatManagerService>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;

  beforeEach(async () => {
    const mockPlayer = new Player(new InventorySet(), 1);
    const mockMonster = new Monster(1, 'Common', 0, 1);
    const mockWeapon = new Weapon('Sword', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Sword', 1, [], [], 'Common');

    mockCombatService = createCombatManagerServiceMock(
      ['nextMonster'],
      {
        _currentMonster: mockMonster,
        _currentMonsterWeapon: mockWeapon,
        combatActive: true,
        recentAttacks: []
      }
    );

    mockPlayerService = createPlayerManagementServiceMock(
      [],
      {
        player: mockPlayer
      }
    );

    await TestBed.configureTestingModule({
      declarations: [ CombatPageComponent ],
      providers: [
        { provide: CombatManagerService, useValue: mockCombatService },
        { provide: PlayerManagementService, useValue: mockPlayerService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CombatPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
  it('always renders the prize column with the loot feed inside, so nothing shifts between fights', () => {
    const host = fixture.nativeElement as HTMLElement;
    const prize = host.querySelector('.left-panel');
    expect(prize).not.toBeNull();
    expect(prize!.querySelector('app-player-info-panel')).not.toBeNull();
    expect(prize!.querySelector('app-loot-feed')).not.toBeNull();
    expect(host.querySelector('.encounter-region app-wall-advisor')).not.toBeNull();
    expect(host.querySelector('.top-row')).not.toBeNull();
    expect(host.querySelector('.speed-control')).toBeNull();
  });
  it("describes pace against the best boss time", () => {
    const p = (delta: number | null) => ({ level: 10, recordSeconds: 50, currentSeconds: 60, delta });
    expect(component.vsBestText(p(null))).toBe("");
    expect(component.vsBestText(p(0))).toBe("Best pace");
    expect(component.vsBestText(p(75))).toBe("1m 15s ahead of your best");
    expect(component.vsBestText(p(-12))).toBe("12s behind your best");
  });

  it("has no vs-best chip before a boss is cleared", () => {
    expect(component.vsBest).toBeNull();
  });

  it("maps live engine statuses to status icon ids with a stable array while unchanged", () => {
    const svc = mockCombatService as any;
    Object.defineProperty(svc, 'phase', { value: 'fighting', configurable: true });
    Object.defineProperty(svc, 'engine', { value: { statuses: { shield: {}, slow: {}, dodge: {} } }, configurable: true });
    expect(component.playerStatuses).toEqual(['shielded']);
    expect(component.monsterStatuses).toEqual(['frozen']);
    expect(component.playerStatuses).toBe(component.playerStatuses);
    Object.defineProperty(svc, 'phase', { value: 'won', configurable: true });
    expect(component.playerStatuses).toEqual([]);
  });

  it("exposes the selected title", () => {
    expect(component.selectedTitle).toBeNull();
  });

  describe('manual Equip', () => {
    let cue: jasmine.Spy;
    beforeEach(() => {
      cue = spyOn(TestBed.inject(AudioService), 'cue');
      spyOn(TestBed.inject(SaveSlotManagerService), 'saveCurrentSlot').and.resolveTo();
      const svc = mockCombatService as any;
      svc.generateMonster = svc.generateMonster ?? jasmine.createSpy('generateMonster');
      spyOn(mockPlayerService.player, 'equipItem');
    });

    it('plays the equip cue when a reward item is equipped', async () => {
      (mockCombatService as any)._rewardItem = new Weapon('Axe', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Axe', 1, [], [], 'Common');
      await component.equip();
      expect(cue).toHaveBeenCalledOnceWith('equip');
    });

    it('does not play the equip cue when there is no reward item', async () => {
      (mockCombatService as any)._rewardItem = undefined;
      await component.equip();
      expect(cue).not.toHaveBeenCalled();
    });
  });
});

@Component({ selector: 'app-wall-advisor', standalone: false, template: '<div data-test="advisor" style="height:80px">advice</div>' })
class StubWallAdvisorComponent {}

@Component({ selector: 'app-encounter-panel', standalone: false, template: '<div style="height:100px">panel</div>' })
class StubEncounterPanelComponent {}

describe('CombatPageComponent advisor placement (fu-215)', () => {
  it('places the advisor in flow, above the encounter panel, never overlaying it', async () => {
    const mockCombat = createCombatManagerServiceMock(['nextMonster'], {
      _currentMonster: new Monster(1, 'Common', 0, 1),
      combatActive: true,
      recentAttacks: []
    });
    const mockPlayers = createPlayerManagementServiceMock([], { player: new Player(new InventorySet(), 1) });
    await TestBed.configureTestingModule({
      declarations: [CombatPageComponent, StubWallAdvisorComponent, StubEncounterPanelComponent],
      providers: [
        { provide: CombatManagerService, useValue: mockCombat },
        { provide: PlayerManagementService, useValue: mockPlayers }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    const fixture = TestBed.createComponent(CombatPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    document.body.appendChild(host);
    try {
      const advisor = host.querySelector('.encounter-region app-wall-advisor') as HTMLElement;
      const panel = host.querySelector('.encounter-region app-encounter-panel') as HTMLElement;
      expect(advisor).not.toBeNull();
      expect(panel).not.toBeNull();
      expect(['absolute', 'fixed']).not.toContain(getComputedStyle(advisor).position);
      const a = advisor.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      expect(a.height).toBeGreaterThan(0);
      expect(p.height).toBeGreaterThan(0);
      expect(a.bottom).toBeLessThanOrEqual(p.top);
    } finally {
      host.remove();
    }
  });
});

describe('CombatPageComponent stylesheet rules (fu-220)', () => {
  // Reads the stylesheet rules, not computed style: the Karma viewport is <= 1100px wide, so the narrow-screen media rule
  // (`max-height: none`) always wins computed style and the desktop rules under test never apply.
  let fixture: ComponentFixture<CombatPageComponent>;
  beforeEach(async () => {
    const mockCombat = createCombatManagerServiceMock(['nextMonster'], {
      _currentMonster: new Monster(1, 'Common', 0, 1),
      combatActive: true,
      recentAttacks: []
    });
    const mockPlayers = createPlayerManagementServiceMock([], { player: new Player(new InventorySet(), 1) });
    await TestBed.configureTestingModule({
      declarations: [CombatPageComponent],
      providers: [
        { provide: CombatManagerService, useValue: mockCombat },
        { provide: PlayerManagementService, useValue: mockPlayers }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(CombatPageComponent);
    fixture.detectChanges();
  });

  // Rules outside any @media block whose selector passes `match`.
  const rules = (match: (sel: string) => boolean): CSSStyleRule[] => {
    const found: CSSStyleRule[] = [];
    const walk = (list: CSSRuleList, media: boolean) => {
      Array.from(list).forEach(r => {
        const sr = r as CSSStyleRule;
        if (sr.selectorText && !media && match(sr.selectorText)) { found.push(sr); }
        const nested = (r as CSSGroupingRule).cssRules;
        if (nested) { walk(nested, media || r instanceof CSSMediaRule); }
      });
    };
    Array.from(document.styleSheets).forEach(s => { try { walk(s.cssRules, false); } catch { /* cross-origin sheet */ } });
    return found;
  };

  it('caps the advice card and keeps its option buttons pinned in view (desktop rules)', () => {
    const cap = rules(s => /\.advisor-overlay$/.test(s.trim().replace(/\[_ng[a-z0-9-]*\]/g, ''))).filter(r => r.style.maxHeight);
    expect(cap.length).withContext('advisor-overlay cap rule').toBeGreaterThan(0);
    const last = cap[cap.length - 1];
    expect(parseFloat(last.style.maxHeight)).withContext('cap leaves room for the Risk Policy panel').toBeLessThanOrEqual(200);
    expect(last.style.overflowY).toBe('auto');
    const opts = rules(s => s.includes('.advisor-overlay') && s.includes('.options'));
    expect(opts.length).withContext('options rule').toBeGreaterThan(0);
    expect(opts.some(r => r.style.position === 'sticky' && r.style.bottom === '0px')).withContext('options sticky at bottom').toBeTrue();
  });

  it('lets the encounter panel fit its content (fu-231: height auto, not 100%)', () => {
    const r = rules(s => s.replace(/\[_ng[a-z0-9-]*\]/g, '').replace(/\s+/g, ' ').trim().endsWith('.encounter-region app-encounter-panel'));
    expect(r.length).withContext('encounter panel rule').toBeGreaterThan(0);
    expect(r[r.length - 1].style.height).toBe('auto');
  });

  it('centres the defeat line in the prize column (desktop rule)', () => {
    const r = rules(s => s.includes('.loss-message:only-child'));
    expect(r.length).withContext('defeat centring rule').toBeGreaterThan(0);
    const st = r[0].style;
    expect(st.display).toBe('flex');
    expect(st.alignItems).toBe('center');
    expect(st.justifyContent).toBe('center');
    expect(st.height).toBe('100%');
  });

  it('shrinks the defeated prize panel to its content (fu-222 desktop rule)', () => {
    const r = rules(s => {
      const sel = s.replace(/\[_ng[a-z0-9-]*\]/g, '');
      return sel.includes('app-player-info-panel:has(') && sel.includes('.loss-message:only-child')
        && !sel.includes('comparison-container') && !sel.includes('app-loot-feed');
    });
    expect(r.length).withContext('defeated prize panel rule').toBeGreaterThan(0);
    const st = r[0].style;
    expect(st.flexGrow).toBe('0');
    expect(st.flexShrink).toBe('0');
    expect(st.flexBasis).toBe('auto');
    expect(st.getPropertyPriority('flex-grow')).withContext('beats the host rule flex !important').toBe('important');
    expect(st.height).toBe('auto');
  });
});

// The page is OnPush and every value is read from a service with no stream behind it. A root fixture's
// detectChanges always redraws, so it is wrapped in an Eager (Default CD) host: only the page's own
// ngDoCheck (markForCheck) or its 250 ms timer (detectChanges) can redraw it here.
@Component({ selector: 'app-page-host', standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: '<app-combat-page></app-combat-page>' })
class PageHostComponent {}

/** Counts how often the page's template refresh reaches it (its ngDoCheck runs only when the page is re-checked). */
@Component({ selector: 'app-combat-display', standalone: false, template: '' })
class StubCombatDisplayComponent implements DoCheck {
  @Input() playerCurrentHP = 0;
  @Input() events: unknown[] = [];
  checks = 0;
  ngDoCheck(): void { this.checks++; }
}

describe('CombatPageComponent OnPush refresh (fu-244)', () => {
  let fixture: ComponentFixture<PageHostComponent>;
  let mockCombat: any;
  let player: Player;
  const el = () => fixture.nativeElement as HTMLElement;
  const axe = () => new Weapon('Axe', 'Main Hand', 'img', 10, 20, 1.5, 15, 25, 1.2, 'Axe', 1, [], [], 'Common');

  beforeEach(async () => {
    player = new Player(new InventorySet(), 1);
    mockCombat = createCombatManagerServiceMock(['nextMonster'], {
      _currentMonster: new Monster(1, 'Common', 0, 1),
      combatActive: true,
      recentAttacks: []
    });
    const mockPlayers = createPlayerManagementServiceMock([], { player });
    await TestBed.configureTestingModule({
      declarations: [CombatPageComponent, PageHostComponent, StubCombatDisplayComponent],
      providers: [
        { provide: CombatManagerService, useValue: mockCombat },
        { provide: PlayerManagementService, useValue: mockPlayers }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
  });

  it('redraws service state changes when the app next checks the page (ngDoCheck)', () => {
    fixture = TestBed.createComponent(PageHostComponent);
    fixture.detectChanges();
    expect(el().querySelector('.loot-reveal')).toBeNull();
    const display = fixture.debugElement.query(By.directive(StubCombatDisplayComponent)).componentInstance as StubCombatDisplayComponent;
    const hp0 = display.playerCurrentHP;
    mockCombat._rewardItem = axe();
    player.currentHp = hp0 - 1;
    fixture.detectChanges();
    expect(el().querySelector('.loot-reveal .loot-name')!.textContent).toContain('Axe');
    expect(display.playerCurrentHP).toBe(hp0 - 1);
    mockCombat._rewardItem = undefined;
    fixture.detectChanges();
    expect(el().querySelector('.loot-reveal')).toBeNull();
  });

  it('redraws on its own 250 ms timer when nothing else checks the page', fakeAsync(() => {
    fixture = TestBed.createComponent(PageHostComponent);
    fixture.detectChanges();
    expect(el().querySelector('.loot-reveal')).toBeNull();
    mockCombat._rewardItem = axe();
    tick(250);
    expect(el().querySelector('.loot-reveal .loot-name')!.textContent).toContain('Axe');
    fixture.destroy();
    flush();
  }));

  it('re-checks the combat display when a combat event is pushed in place onto recentAttacks, and not otherwise', () => {
    fixture = TestBed.createComponent(PageHostComponent);
    fixture.detectChanges();
    const display = fixture.debugElement.query(By.directive(StubCombatDisplayComponent)).componentInstance as StubCombatDisplayComponent;
    const list = mockCombat.recentAttacks;
    const checks = display.checks;
    fixture.detectChanges();
    expect(display.checks).withContext('nothing changed: the OnPush page is skipped').toBe(checks);
    list.push({ damage: 5, source: 'monster', timestamp: 1, wasCrit: false });
    expect(mockCombat.recentAttacks).toBe(list);
    fixture.detectChanges();
    expect(display.checks).withContext('same array reference, one more entry').toBe(checks + 1);
    expect(display.events.length).toBe(1);
  });
});
