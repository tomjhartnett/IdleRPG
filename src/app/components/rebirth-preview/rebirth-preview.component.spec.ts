import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { PlayerManagementService } from '../../services/player-management.service';
import { CombatManagerService } from '../../services/combat-manager.service';
import { RunHistoryService } from '../../services/run-history.service';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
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

  it('focuses "Not yet", traps Tab inside, and returns focus to the opener on close', async () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const panel = document.createElement('div');
    panel.className = 'rebirth-panel';
    panel.innerHTML = '<button class="btn-cancel">Not yet</button><button class="btn-confirm">Reforge</button>';
    document.body.appendChild(panel);
    comp.open();
    await new Promise(r => setTimeout(r));
    const [cancel, confirm] = Array.from(panel.querySelectorAll('button'));
    expect(document.activeElement).toBe(cancel);

    confirm.focus();
    const tab = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
    comp.onKeydown(tab);
    expect(tab.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(cancel);

    const back = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, cancelable: true });
    comp.onKeydown(back);
    expect(document.activeElement).toBe(confirm);

    comp.cancel();
    expect(document.activeElement).toBe(opener);
    panel.remove();
    opener.remove();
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

  async function render(extra: any, unlocked = false) {
    const { NO_ERRORS_SCHEMA } = await import('@angular/core');
    const { PlayerManagementService } = await import('../../services/player-management.service');
    const { CombatManagerService } = await import('../../services/combat-manager.service');
    const { RunHistoryService } = await import('../../services/run-history.service');
    const { CompactNumberPipe } = await import('../../pipes/compact-number.pipe');
    const player: any = {
      canUpgradeWeapon: unlocked, reforgeRankCap: 3,
      buildRebirthPreview: () => ({ unlocked, currentWeaponTier: 'Mythic ★3', nextWeaponTier: 'Mythic ★4', currentWeaponLevel: 35, requiredLevel: 35, levelsRemaining: unlocked ? 0 : 2, retained: [], lost: [], currentStartingDps: 1, projectedStartingDps: 2, projectedStartingLevel: 1, bonusStartingLevels: 0, previousPeakLevel: 0, previousRunSeconds: null, estimatedRecoverySeconds: null }),
      ...extra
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
    return fx;
  }
  const mainHand = (rank: number) => ({ inventorySet: { slots: new Map([['Main Hand', { reforgeRank: rank }]]) } });

  it('capped modal shows the weapon once, no change, no projected block', async () => {
    const fx = await render({ reforgeCapped: true, ...mainHand(3) });
    const el = fx.nativeElement as HTMLElement;
    expect(el.querySelectorAll('[data-test="weapon-single"]').length).toBe(1);
    expect(el.textContent).not.toContain('Becomes');
    expect(el.querySelector('[data-test="no-change"]')?.textContent).toContain('No change: star cap reached');
    expect(el.querySelector('[data-test="projected-dps"]')).toBeNull();
    expect(el.textContent).toContain('This weapon is at its star cap');
    fx.componentInstance.cancel();
  });

  it('over-cap weapon gets the above-cap notice', async () => {
    const fx = await render({ reforgeCapped: true, ...mainHand(20) });
    const txt = (fx.nativeElement as HTMLElement).querySelector('[data-test="star-cap-locked"]')?.textContent || '';
    expect(txt).toContain('above its star cap');
    expect(txt).toContain('stars kept');
    expect(txt).not.toContain('at its star cap');
    fx.componentInstance.cancel();
  });

  it('level-locked and unlocked modals keep the weapon trade and projection', async () => {
    for (const unlocked of [false, true]) {
      TestBed.resetTestingModule();
      const fx = await render({ reforgeCapped: false }, unlocked);
      const el = fx.nativeElement as HTMLElement;
      expect(el.textContent).toContain('Becomes');
      expect(el.querySelector('[data-test="projected-dps"]')).not.toBeNull();
      expect(el.querySelector('[data-test="no-change"]')).toBeNull();
      fx.componentInstance.cancel();
    }
  });

  it('renders cap note, locked button and explanation', async () => {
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

  it('clicking the backdrop closes the preview', async () => {
    const fx = await render({ reforgeCapped: false });
    const backdrop = (fx.nativeElement as HTMLElement).querySelector('.rebirth-backdrop') as HTMLElement;
    expect(backdrop).toBeTruthy();
    backdrop.click();
    fx.detectChanges();
    expect(fx.componentInstance.preview).toBeNull();
  });

  it('Escape closes the preview', async () => {
    const fx = await render({ reforgeCapped: false });
    expect(fx.componentInstance.preview).toBeTruthy();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fx.detectChanges();
    expect(fx.componentInstance.preview).toBeNull();
  });

  describe('focus trap per dialog state', () => {
    const label = (e: Element | null) => (e?.textContent || '').trim();
    /** Press Tab / Shift+Tab n times through the trap, recording the focused button label after each press. */
    function order(c: RebirthPreviewComponent, shift: boolean, n: number): string[] {
      const seen: string[] = [];
      for (let i = 0; i < n; i++) {
        const ev = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: shift, cancelable: true });
        c.onKeydown(ev);
        // When the trap leaves the event alone the browser moves focus natively; emulate that step.
        if (!ev.defaultPrevented) {
          const btns = Array.from(document.querySelectorAll<HTMLElement>('.rebirth-panel button:not([disabled])'));
          const at = btns.indexOf(document.activeElement as HTMLElement);
          btns[at + (shift ? -1 : 1)].focus();
        }
        seen.push(label(document.activeElement));
      }
      return seen;
    }
    async function openDialog(extra: any, unlocked: boolean) {
      TestBed.resetTestingModule();
      const fx = await render(extra, unlocked);
      document.body.appendChild(fx.nativeElement);
      (fx.nativeElement as HTMLElement).querySelector<HTMLElement>('.btn-cancel')!.focus();
      return fx;
    }

    it('available (Not yet + Reforge): Tab and Shift+Tab cycle both buttons', async () => {
      const fx = await openDialog({ reforgeCapped: false }, true);
      expect(label(document.activeElement)).toBe('Not yet');
      expect(order(fx.componentInstance, false, 4)).toEqual(['Reforge', 'Not yet', 'Reforge', 'Not yet']);
      expect(order(fx.componentInstance, true, 4)).toEqual(['Reforge', 'Not yet', 'Reforge', 'Not yet']);
      fx.componentInstance.cancel();
      fx.nativeElement.remove();
    });

    it('level-locked (only Close enabled): focus stays on Close both ways', async () => {
      const fx = await openDialog({ reforgeCapped: false }, false);
      const enabled = (fx.nativeElement as HTMLElement).querySelectorAll('.rebirth-panel button:not([disabled])');
      expect(enabled.length).toBe(1);
      expect(order(fx.componentInstance, false, 3)).toEqual(['Close', 'Close', 'Close']);
      expect(order(fx.componentInstance, true, 3)).toEqual(['Close', 'Close', 'Close']);
      fx.componentInstance.cancel();
      fx.nativeElement.remove();
    });

    it('star-capped (only Close enabled): focus stays on Close both ways', async () => {
      const fx = await openDialog({ reforgeCapped: true, ...mainHand(3) }, false);
      const enabled = (fx.nativeElement as HTMLElement).querySelectorAll('.rebirth-panel button:not([disabled])');
      expect(enabled.length).toBe(1);
      expect(order(fx.componentInstance, false, 3)).toEqual(['Close', 'Close', 'Close']);
      expect(order(fx.componentInstance, true, 3)).toEqual(['Close', 'Close', 'Close']);
      fx.componentInstance.cancel();
      fx.nativeElement.remove();
    });
  });

  it('redraws when the weapon rank hits the cap through the service (OnPush stale check)', fakeAsync(() => {
    const player: any = {
      player: { level: 10 }, canUpgradeWeapon: true, reforgeCapped: false, reforgeRankCap: 3,
      inventorySet: { slots: new Map([['Main Hand', { level: 10, reforgeRank: 2 }]]) },
      buildRebirthPreview: () => ({ unlocked: true, currentWeaponTier: 'Mythic ★2', nextWeaponTier: 'Mythic ★3', currentWeaponLevel: 10, requiredLevel: 10, levelsRemaining: 0, retained: [], lost: [], currentStartingDps: 1, projectedStartingDps: 2, projectedStartingLevel: 1, bonusStartingLevels: 0, previousPeakLevel: 0, previousRunSeconds: null, estimatedRecoverySeconds: null })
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
    tick(250);
    const el = fx.nativeElement as HTMLElement;
    // The preview is unlocked, so the "at its star cap" lock text never shows here; the capped
    // headline ("No change: star cap reached") is what the template draws once reforgeCapped is true.
    expect(el.textContent).not.toContain('No change: star cap reached');

    player.reforgeCapped = true;
    player.inventorySet.slots.get('Main Hand').reforgeRank = 3;
    tick(250);
    expect(el.textContent).toContain('No change: star cap reached');
    fx.destroy();
  }));
});
