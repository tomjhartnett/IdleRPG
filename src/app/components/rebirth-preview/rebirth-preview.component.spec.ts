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
