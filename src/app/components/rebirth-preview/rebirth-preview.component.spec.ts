import { RebirthPreviewComponent } from './rebirth-preview.component';
import { BehaviorSubject } from 'rxjs';

describe('RebirthPreviewComponent', () => {
  let combat: any;
  let comp: RebirthPreviewComponent;
  let history: any;

  beforeEach(() => {
    combat = { isPaused: false, performRebirth: jasmine.createSpy('rebirth') };
    const player: any = {
      canUpgradeWeapon: true,
      buildRebirthPreview: () => ({ unlocked: true, nextWeaponTier: 'Epic', projectedStartingLevel: 12 })
    };
    history = {
      previousRun: null,
      currentPeak: 5,
      getRecoveryComparison: () => new BehaviorSubject(null)
    };
    comp = new RebirthPreviewComponent(player, combat, history);
  });

  it('pauses combat while open and restores it on Escape', () => {
    comp.open();
    expect(combat.isPaused).toBeTrue();
    comp.onEscape();
    expect(comp.preview).toBeNull();
    expect(combat.isPaused).toBeFalse();
  });

  it('shows the star cap and the capped lock explanation', () => {
    const player: any = {
      canUpgradeWeapon: false, reforgeCapped: true, reforgeRankCap: 3,
      buildRebirthPreview: () => ({ unlocked: false, nextWeaponTier: 'Mythic ★3', currentWeaponLevel: 35, requiredLevel: 35, levelsRemaining: 0, retained: [], lost: [] })
    };
    const c = new RebirthPreviewComponent(player, combat, history);
    expect(c.reforgeCapped).toBeTrue();
    expect(c.reforgeRankCap).toBe(3);
  });

  it('renders cap note, locked button and explanation', async () => {
    const { TestBed } = await import('@angular/core/testing');
    const { NO_ERRORS_SCHEMA } = await import('@angular/core');
    const { PlayerManagementService } = await import('../../services/player-management.service');
    const { CombatManagerService } = await import('../../services/combat-manager.service');
    const { RunHistoryService } = await import('../../services/run-history.service');
    const { CompactNumberPipe } = await import('../../pipes/compact-number.pipe');
    const player: any = {
      canUpgradeWeapon: false, reforgeCapped: true, reforgeRankCap: 3,
      buildRebirthPreview: () => ({ unlocked: false, currentWeaponTier: 'Mythic ★3', nextWeaponTier: 'Mythic ★3', currentWeaponLevel: 35, requiredLevel: 35, levelsRemaining: 0, retained: [], lost: [], currentStartingDps: 1, projectedStartingDps: 1, projectedStartingLevel: 1, bonusStartingLevels: 0, previousPeakLevel: 0, previousRunSeconds: null, estimatedRecoverySeconds: null })
    };
    TestBed.configureTestingModule({
      declarations: [RebirthPreviewComponent, CompactNumberPipe],
      providers: [
        { provide: PlayerManagementService, useValue: player },
        { provide: CombatManagerService, useValue: combat },
        { provide: RunHistoryService, useValue: history }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    });
    const fx = TestBed.createComponent(RebirthPreviewComponent);
    fx.detectChanges();
    fx.componentInstance.open();
    fx.detectChanges();
    const el = fx.nativeElement as HTMLElement;
    expect(el.querySelector('[data-test="star-cap-note"]')?.textContent).toContain('Star cap for this weapon: 3 (item level 35, one star per 10 levels)');
    expect(el.querySelector('[data-test="locked-why"]')).toBeNull();
    expect(el.querySelector('[data-test="star-cap-locked"]')?.textContent).toContain('higher-level weapon');
    const btn = el.querySelector('.btn-confirm') as HTMLButtonElement;
    expect(btn.disabled).toBeTrue();
    expect(btn.textContent).toContain('star cap');
    fx.componentInstance.cancel();
  });

  it('keeps an existing pause after cancel', () => {
    combat.isPaused = true;
    comp.open();
    comp.cancel();
    expect(combat.isPaused).toBeTrue();
  });

  it('gates the record chip on a real new record', () => {
    comp.recovery = { previousPeak: 229, previousTimeToPeak: 1045, currentTimeToPeak: 1, percentFaster: 99 };
    history.currentPeak = 100;
    expect(comp.recordReached).toBeFalse();
    history.currentPeak = 229;
    expect(comp.recordReached).toBeTrue();
    comp.recovery = null;
    expect(comp.recordReached).toBeFalse();
  });

  it('confirm resumes combat, records a summary and rebirths', () => {
    comp.open();
    comp.confirm();
    expect(combat.isPaused).toBeFalse();
    expect(comp.lastReforge).toEqual({ tier: 'Epic', startingLevel: 12 });
    expect(combat.performRebirth).toHaveBeenCalled();
  });
});
