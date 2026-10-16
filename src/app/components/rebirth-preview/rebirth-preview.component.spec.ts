import { RebirthPreviewComponent } from './rebirth-preview.component';
import { BehaviorSubject } from 'rxjs';

describe('RebirthPreviewComponent', () => {
  let combat: any;
  let comp: RebirthPreviewComponent;

  beforeEach(() => {
    combat = { isPaused: false, performRebirth: jasmine.createSpy('rebirth') };
    const player: any = {
      canUpgradeWeapon: true,
      buildRebirthPreview: () => ({ unlocked: true, nextWeaponTier: 'Epic', projectedStartingLevel: 12 })
    };
    const history: any = {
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

  it('confirm resumes combat, records a summary and rebirths', () => {
    comp.open();
    comp.confirm();
    expect(combat.isPaused).toBeFalse();
    expect(comp.lastReforge).toEqual({ tier: 'Epic', startingLevel: 12 });
    expect(combat.performRebirth).toHaveBeenCalled();
  });
});
