import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { SetConversionComponent } from './set-conversion.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { ItemGeneratorService } from '../../services/item-generator.service';
import { InventorySet } from '../../models/inventory-set.model';
import { createPlayerManagementServiceMock } from '../../testing/mock-services';
import { InventorySlotComponent } from '../inventory-slot/inventory-slot.component';

// fu-317: WCAG relative luminance and contrast from computed "rgb(r, g, b)" colours.
const rgbOf = (c: string): number[] => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
const luminance = (c: string): number => {
  const [r, g, b] = rgbOf(c).map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// .btn has `transition: all 0.2s`: jump to the end, or the computed colours are still the enabled ones.
const settle = (...els: HTMLElement[]): void => els.forEach(e => e.getAnimations({ subtree: true }).forEach(a => a.finish()));

@Component({
  template: `<app-set-conversion></app-set-conversion>`,
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
})
class StaleCheckHostComponent {}

describe('SetConversionComponent', () => {
  let component: SetConversionComponent;
  let fixture: ComponentFixture<SetConversionComponent>;
  let playerService: jasmine.SpyObj<PlayerManagementService>;
  let itemGenService: jasmine.SpyObj<ItemGeneratorService>;

  beforeEach(async () => {
    const mockInventorySet = new InventorySet();
    // Properly structure the setVault with actual set data
    const mockSetVault = {
      sets: {
        'basic_warrior': { 'Main Hand': null, 'Chest': null, 'Legs': null },
        'forest_ranger': { 'Main Hand': null, 'Head': null, 'Chest': null }
      }
    };

    const mockPlayer = {
      inventorySet: mockInventorySet,
      setVault: mockSetVault
    };

    const playerSpy = createPlayerManagementServiceMock(['spendSetTokens', 'updateAllBonuses']);
    Object.defineProperty(playerSpy, 'setTokens', { get: () => 100, configurable: true });
    Object.defineProperty(playerSpy, 'inventorySet', { get: () => mockInventorySet, configurable: true });
    Object.defineProperty(playerSpy, 'player', {
      get: () => mockPlayer,
      configurable: true
    });
    Object.defineProperty(playerSpy, 'setVault', {
      get: () => mockSetVault,
      configurable: true
    });

    const itemGenSpy = jasmine.createSpyObj('ItemGeneratorService', ['generateItem', 'generateSetItem']);

    await TestBed.configureTestingModule({
      declarations: [ SetConversionComponent, StaleCheckHostComponent, InventorySlotComponent ],
      providers: [
        { provide: PlayerManagementService, useValue: playerSpy },
        { provide: ItemGeneratorService, useValue: itemGenSpy }
      ]
    })
    .compileComponents();

    playerService = TestBed.inject(PlayerManagementService) as jasmine.SpyObj<PlayerManagementService>;
    itemGenService = TestBed.inject(ItemGeneratorService) as jasmine.SpyObj<ItemGeneratorService>;
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SetConversionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('help line says the Ancient roll needs Set Mastery at its unlock level', () => {
    const help: HTMLElement = fixture.nativeElement.querySelector('[data-testid="sets-help"]');
    const text = help.textContent ?? '';
    expect(text).toContain('Set Mastery (level ' + component.masteryUnlockLevel + ')');
  });

  it('How it works opens as a compact two-column help list', () => {
    const box: HTMLDetailsElement = fixture.nativeElement.querySelector('details.help-box');
    box.open = true;
    fixture.detectChanges();
    const list: HTMLElement = box.querySelector('.help-list')!;
    expect(box.matches('.sets-toolbar .help-box[open]')).toBeTrue();
    expect(getComputedStyle(list).columnCount).toBe('2');
  });

  it('should list available sets', () => {
    const sets = component.getSets();
    expect(sets.length).toBeGreaterThan(0);
  });

  it('should get pieces for a set', () => {
    const sets = component.getSets();
    if (sets.length > 0) {
      const pieces = component.getPiecesForSet(sets[0].id);
      expect(pieces.length).toBeGreaterThan(0);
    }
  });

  describe('rolling a set piece', () => {
    let tokens: number;
    let vault: any;

    beforeEach(() => {
      tokens = 100;
      vault = { sets: {}, lastModified: 0 };
      const ps: any = component.playerService;
      Object.defineProperty(ps, 'setTokens', { get: () => tokens, configurable: true });
      Object.defineProperty(ps, 'setVault', { get: () => vault, configurable: true });
      ps.player.level = 40;
      ps.spendSetTokens.and.callFake((n: number) => { if (tokens < n) return false; tokens -= n; return true; });
      itemGenService.generateSetItem = jasmine.createSpy('generateSetItem').and.callFake(
        (level: number, setId: string, setName: string, slot: string) => ({ name: setName + ' ' + slot, slot, setId, level, imagePath: 'x.webp' })
      ) as any;
    });

    it('costs exactly 8 and adds one unowned piece to the vault', () => {
      const total = component.piecesLeft;
      const item = component.rollPiece();
      expect(item).not.toBeNull();
      expect(tokens).toBe(92);
      expect(component.piecesLeft).toBe(total - 1);
      expect(vault.sets[item!.setId!][item!.slot]).toBeTruthy();
      expect(component.lastRoll?.name).toBe(item!.name);
      expect(itemGenService.generateSetItem).toHaveBeenCalledWith(40, item!.setId!, jasmine.any(String), item!.slot, jasmine.any(String));
    });

    it('never rolls a piece it already owns; with everything owned it makes an Ancient piece', () => {
      const total = component.piecesLeft;
      tokens = 8 * total;
      const seen = new Set<string>();
      for (let i = 0; i < total; i++) {
        const item = component.rollPiece()!;
        const key = item.setId + '/' + item.slot;
        expect(seen.has(key)).toBeFalse();
        seen.add(key);
      }
      expect(component.piecesLeft).toBe(0);
      expect(tokens).toBe(0);
      tokens = 100;
      expect(component.canRoll()).toBeTrue();
      const ancient = component.rollPiece()!;
      expect(ancient.ancient).toBeTrue();
      expect(component.lastRoll!.ancient).toBeTrue();
      expect(tokens).toBe(92);
    });

    it('is disabled with too few tokens', () => {
      tokens = 7;
      expect(component.canRoll()).toBeFalse();
      expect(component.rollPiece()).toBeNull();
      expect(tokens).toBe(7);
      tokens = 8;
      expect(component.canRoll()).toBeTrue();
    });

    it('help line states the cost and the pity rule', () => {
      fixture.detectChanges();
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('Spend 8 Set Tokens to roll a piece you do not own yet');
      expect(text).toContain('favours the set you are closest to completing');
    });
  });
  describe('vault tab and roll result actions', () => {
    it('switches to the vault tab', () => {
      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('app-loadout-manager')).toBeNull();
      (el.querySelector('[data-testid=tab-vault]') as HTMLElement).click();
      fixture.detectChanges();
      expect(component.tab).toBe('vault');
      expect(el.querySelector('app-loadout-manager')).not.toBeNull();
    });

    it('shows Equip and Show in set buttons on a roll result', () => {
      component.lastRoll = { setId: 'basic_warrior', name: 'X', setName: 'Y', slot: 'Chest', imagePath: '', ancient: false };
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      const btns = Array.from(el.querySelectorAll('[data-testid=roll-result] button')).map(b => b.textContent!.trim());
      expect(btns).toEqual(['Equip', 'Show in set']);
      component.jumpToSet('basic_warrior');
      expect(component.isExpanded('basic_warrior')).toBeTrue();
    });

    it('highlights the jumped set card for 1.5 s then clears it', fakeAsync(() => {
      component.jumpToSet('berserker_rage');
      fixture.detectChanges();
      const card = (fixture.nativeElement as HTMLElement).querySelector('#set-berserker_rage')!;
      expect(card).not.toBeNull();
      expect(component.highlightedSetId).toBe('berserker_rage');
      expect(card.classList).toContain('set-highlight');
      tick(1500);
      fixture.detectChanges();
      expect(component.highlightedSetId).toBeNull();
      expect(card.classList).not.toContain('set-highlight');
    }));
  });

  describe('OnPush refresh', () => {
    it('redraws the token count when it changes through the service', () => {
      const hostFixture = TestBed.createComponent(StaleCheckHostComponent);
      hostFixture.detectChanges();
      const el: HTMLElement = hostFixture.nativeElement;
      expect(el.textContent).toContain('Tokens 100');
      Object.defineProperty(playerService, 'setTokens', { get: () => 42, configurable: true });
      hostFixture.detectChanges();
      expect(el.textContent).toContain('Tokens 42');
    });
  });

  describe('collected pieces count', () => {
    it('is computed once per set per redraw and the rendered counts match', () => {
      const hostFixture = TestBed.createComponent(StaleCheckHostComponent);
      const spy = spyOn(SetConversionComponent.prototype, 'getCollectedPiecesCount').and.returnValue(1);
      hostFixture.detectChanges();
      const el: HTMLElement = hostFixture.nativeElement;
      const sets = component.getSets();
      expect(spy.calls.count()).toBe(sets.length);
      const sections = Array.from(el.querySelectorAll('.set-section'));
      expect(sections.length).toBe(sets.length);
      sections.forEach((sec, i) => {
        expect(sec.querySelectorAll('.pip.on').length).toBe(1);
        expect(sec.querySelector('.pips')!.getAttribute('aria-label')).toBe('1 of ' + sets[i].slots.length + ' pieces collected');
        expect(sec.textContent).toContain('Collected: 1 / ' + sets[i].slots.length);
      });
    });
  });

  describe('sets page layout', () => {
    const order = (el: HTMLElement) => Array.from(el.querySelectorAll('.set-section')).map(s => s.id);

    it('keeps the card order when a card is opened, jumped to, or all are expanded', fakeAsync(() => {
      const el: HTMLElement = fixture.nativeElement;
      const ids = component.getSets().map(s => 'set-' + s.id);
      expect(ids.length).toBeGreaterThan(2);
      expect(ids).toContain('set-berserker_rage');
      expect(order(el)).toEqual(ids);
      component.toggleSet('berserker_rage');
      fixture.detectChanges();
      expect(order(el)).toEqual(ids);
      expect(ids).toContain('set-shadow_dance');
      component.jumpToSet('shadow_dance');
      fixture.detectChanges();
      expect(order(el)).toEqual(ids);
      component.expandAll();
      fixture.detectChanges();
      expect(order(el)).toEqual(ids);
      tick(1500);
    }));

    it('an open card fits a 1366x768 laptop: 6 piece columns and under 700 px tall', () => {
      const w = window.innerWidth;
      // Fails (never skips) if the Karma window ever grows past the max-width 1799px rules (review rev_c07e2c15c2ef-2).
      expect(w).withContext('Karma window must be under 1800 px for the 1366 layout rules').toBeLessThan(1800);
      const hostFixture = TestBed.createComponent(StaleCheckHostComponent);
      const host: HTMLElement = hostFixture.nativeElement;
      document.body.appendChild(host);
      // 1366 sets column is about 790 px wide (2 cards of about 385 px); below 1100 the window gives one column.
      host.style.width = (w >= 1100 ? 790 : 385) + 'px';
      hostFixture.detectChanges();
      const comp = hostFixture.debugElement.children[0].componentInstance as SetConversionComponent;
      comp.toggleSet('berserker_rage');
      hostFixture.detectChanges();
      const card = host.querySelector('#set-berserker_rage') as HTMLElement;
      const grid = card.querySelector('.pieces-grid') as HTMLElement;
      expect(grid).not.toBeNull();
      expect(getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length).toBe(6);
      expect(card.getBoundingClientRect().height).toBeLessThan(700);
      host.remove();
    });

    // fu-317: at 1366 the owned piece's 70 px picture stuck out of its 57 px tile and over the green frame
    it('an owned piece picture sits inside its tile at 1366 (compact layout)', () => {
      expect(window.innerWidth).withContext('Karma window must be under 1800 px').toBeLessThan(1800);
      const hostFixture = TestBed.createComponent(StaleCheckHostComponent);
      const host: HTMLElement = hostFixture.nativeElement;
      document.body.appendChild(host);
      host.style.width = (window.innerWidth >= 1100 ? 790 : 385) + 'px';
      const comp = hostFixture.debugElement.children[0].componentInstance as SetConversionComponent;
      const slot = comp.getSets().find(s => s.id === 'berserker_rage')!.slots[0];
      const item = { name: 'Test piece', slot, setId: 'berserker_rage', rarity: 'Rare', level: 10, imagePath: 'x.webp' };
      const ps: any = comp.playerService;
      Object.defineProperty(ps, 'setVault', { get: () => ({ sets: { berserker_rage: { [slot]: item } }, lastModified: 0 }), configurable: true });
      hostFixture.detectChanges();
      comp.toggleSet('berserker_rage');
      hostFixture.detectChanges();
      const tile = host.querySelector('#set-berserker_rage .item-container.owned') as HTMLElement;
      expect(tile).not.toBeNull();
      const pic = tile.querySelector('.item-picture') as HTMLElement;
      expect(pic).not.toBeNull();
      const t = tile.getBoundingClientRect();
      const p = pic.getBoundingClientRect();
      expect(p.left).withContext('picture left vs tile left').toBeGreaterThanOrEqual(t.left);
      expect(p.right).withContext('picture right vs tile right').toBeLessThanOrEqual(t.right);
      expect(p.top).withContext('picture top vs tile top').toBeGreaterThanOrEqual(t.top);
      expect(p.bottom).withContext('picture bottom vs tile bottom').toBeLessThanOrEqual(t.bottom);
      host.remove();
    });

    // fu-312 (review rev_44d9eaa6dd20-1): scroll-driven Roll again (view-timeline --tb in the component CSS)
    describe('scroll-driven Roll again (help open)', () => {
      const raf2 = () => new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      let scroller: HTMLElement;
      let host: HTMLElement;
      let again: HTMLElement;
      let toolbarRoll: HTMLElement;
      let supported = true;

      beforeEach(async () => {
        supported = CSS.supports('animation-timeline: view()');
        if (!supported) {
          return;
        }
        const hostFixture = TestBed.createComponent(StaleCheckHostComponent);
        host = hostFixture.nativeElement;
        // The real scroll container is .card-body (the component CSS bounds the host height).
        host.style.height = '300px';
        host.style.width = '790px';
        document.body.appendChild(host);
        hostFixture.detectChanges();
        const comp = hostFixture.debugElement.children[0].componentInstance as SetConversionComponent;
        comp.lastRoll = { setId: 'berserker_rage', name: 'X', setName: 'Y', slot: 'Chest', imagePath: '', ancient: false };
        comp.expandAll();
        hostFixture.detectChanges();
        const box = host.querySelector('details.help-box') as HTMLDetailsElement;
        box.open = true;
        hostFixture.detectChanges();
        again = host.querySelector('[data-testid=roll-again]') as HTMLElement;
        toolbarRoll = host.querySelector('.sets-toolbar button.btn') as HTMLElement;
        scroller = host.querySelector('.card-body') as HTMLElement;
        const spacer = document.createElement('div');
        spacer.style.height = '1500px';
        scroller.appendChild(spacer);
        await raf2();
      });

      afterEach(() => host?.remove());

      it('at scroll top only the toolbar Roll button shows (Roll again hidden)', async () => {
        if (!supported) { pending('animation-timeline: view() is not supported in this browser'); return; }
        expect(scroller.scrollTop).toBe(0);
        expect(getComputedStyle(again).visibility).toBe('hidden');
        expect(getComputedStyle(toolbarRoll).visibility).toBe('visible');
      });

      it('once the toolbar has scrolled out, Roll again becomes visible', async () => {
        if (!supported) { pending('animation-timeline: view() is not supported in this browser'); return; }
        expect(scroller.scrollHeight).withContext('content must overflow the 300 px scroller').toBeGreaterThan(scroller.clientHeight + 1000);
        // Only the scroll-driven animations change these: hidden at the top, visible after scrolling.
        expect(scroller.scrollTop).toBe(0);
        expect(getComputedStyle(again).visibility).toBe('hidden');
        scroller.scrollTop = scroller.scrollHeight;
        await raf2();
        await raf2();
        expect(scroller.scrollTop).toBeGreaterThan(500);
        expect(getComputedStyle(again).visibility).toBe('visible');
        expect(parseFloat(getComputedStyle(toolbarRoll.closest('.sets-toolbar') as HTMLElement).opacity)).toBeLessThan(0.5);
      });

      it('Roll again stays hidden until the toolbar has fully faded (no two-button overlap)', async () => {
        if (!supported) { pending('animation-timeline: view() is not supported in this browser'); return; }
        const toolbar = toolbarRoll.closest('.sets-toolbar') as HTMLElement;
        const samples: { top: number; opacity: number; visible: boolean }[] = [];
        for (let i = 0; i < 400; i++) {
          scroller.scrollTop = i * 5;
          await raf2();
          const s = {
            top: scroller.scrollTop,
            opacity: parseFloat(getComputedStyle(toolbar).opacity),
            visible: getComputedStyle(again).visibility === 'visible',
          };
          samples.push(s);
          if (s.visible && s.opacity <= 0.01) { break; }
        }
        for (const s of samples) {
          if (s.opacity > 0.01) {
            expect(s.visible).withContext(`scrollTop ${s.top}, opacity ${s.opacity}`).toBeFalse();
          }
        }
        expect(samples.some(s => s.opacity > 0.01 && s.opacity < 0.99)).withContext('the fade was never sampled').toBeTrue();
        const last = samples[samples.length - 1];
        expect(last.visible).withContext(`scrollTop ${last.top}`).toBeTrue();
        expect(last.opacity).withContext(`scrollTop ${last.top}`).toBeLessThanOrEqual(0.01);
      });
    });

    // review rev_c07e2c15c2ef-1: the fu-307 sticky layout and the Missing label
    it('keeps the bar and roll line sticky; with How it works open only the roll line sticks', () => {
      component.lastRoll = { setId: 'berserker_rage', name: 'X', setName: 'Y', slot: 'Chest', imagePath: '', ancient: false };
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      const sticky = el.querySelector('.sets-sticky') as HTMLElement;
      const line = el.querySelector('.roll-line') as HTMLElement;
      const again = el.querySelector('[data-testid=roll-again]') as HTMLElement;
      expect(sticky.contains(line)).toBeTrue();
      expect(line.contains(el.querySelector('[data-testid=roll-result]'))).toBeTrue();
      expect(getComputedStyle(sticky).position).toBe('sticky');
      expect(getComputedStyle(again).display).toBe('none');
      const box: HTMLDetailsElement = el.querySelector('details.help-box')!;
      box.open = true;
      fixture.detectChanges();
      expect(getComputedStyle(sticky).display).toBe('contents');
      expect(getComputedStyle(line).position).toBe('sticky');
      expect(getComputedStyle(again).display).not.toBe('none');
      box.open = false;
      fixture.detectChanges();
      expect(getComputedStyle(again).display).toBe('none');
      expect(getComputedStyle(sticky).position).toBe('sticky');
      expect(getComputedStyle(sticky).display).not.toBe('contents');
    });

    it('Roll again calls rollPiece when clicked', () => {
      const spy = spyOn(component, 'rollPiece').and.callThrough();
      const again = fixture.nativeElement.querySelector('[data-testid=roll-again]') as HTMLButtonElement;
      expect(again.disabled).toBeFalse();
      again.click();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('Roll again is disabled when tokens are short', () => {
      Object.defineProperty(component.playerService, 'setTokens', { get: () => 0, configurable: true });
      fixture.detectChanges();
      expect(component.canRoll()).toBeFalse();
      const again = fixture.nativeElement.querySelector('[data-testid=roll-again]') as HTMLButtonElement;
      expect(again.disabled).toBeTrue();
    });

    it('a disabled Roll again says why (visible text and title)', () => {
      Object.defineProperty(component.playerService, 'setTokens', { get: () => 6, configurable: true });
      fixture.detectChanges();
      const again = fixture.nativeElement.querySelector('[data-testid=roll-again]') as HTMLButtonElement;
      expect(again.title).toBe('Need ' + component.rollCost + ' tokens, have 6');
      expect(again.querySelector('[data-testid=roll-again-why]')?.textContent).toContain('need ' + (component.rollCost - 6) + ' more');
    });

    // fu-317: both roll buttons read as disabled by a solid look (not whole-button opacity), and the reason is readable
    it('both roll buttons share the disabled look when tokens are short', () => {
      const el: HTMLElement = fixture.nativeElement;
      const header = el.querySelector('[data-testid=roll-header]') as HTMLButtonElement;
      const again = el.querySelector('[data-testid=roll-again]') as HTMLButtonElement;
      const enabledBg = getComputedStyle(header).backgroundColor;
      Object.defineProperty(component.playerService, 'setTokens', { get: () => 6, configurable: true });
      fixture.detectChanges();
      expect(header.disabled).toBeTrue();
      expect(again.disabled).toBeTrue();
      settle(header, again);
      const h = getComputedStyle(header);
      const a = getComputedStyle(again);
      expect(h.backgroundColor).not.toBe(enabledBg);
      expect(a.backgroundColor).toBe(h.backgroundColor);
      expect(a.color).toBe(h.color);
      expect(h.opacity).toBe('1');
      expect(a.opacity).toBe('1');
      expect(h.cursor).toBe('not-allowed');
      expect(a.cursor).toBe('not-allowed');
    });

    it('the disabled reason is at least 11 px with contrast of at least 4.5:1, and the header is tied to its reason', () => {
      Object.defineProperty(component.playerService, 'setTokens', { get: () => 6, configurable: true });
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      const again = el.querySelector('[data-testid=roll-again]') as HTMLButtonElement;
      const why = el.querySelector('[data-testid=roll-again-why]') as HTMLElement;
      settle(again);
      const cs = getComputedStyle(why);
      expect(parseFloat(cs.fontSize)).toBeGreaterThanOrEqual(11);
      expect(parseFloat(cs.opacity)).toBe(1);
      expect(contrast(cs.color, getComputedStyle(again).backgroundColor)).toBeGreaterThanOrEqual(4.5);
      const header = el.querySelector('[data-testid=roll-header]') as HTMLButtonElement;
      const id = header.getAttribute('aria-describedby');
      expect(id).toBe('roll-shortfall');
      expect(el.querySelector('#' + id)?.textContent).toContain('2 more');
    });

    it('a long piece name stays on one line inside the roll line (ellipsis, title keeps the full text)', () => {
      component.lastRoll = { ...component.lastRoll!, name: 'Greater Dragonbone Guardian of the Eternal Frostbound Citadel Vanguard' };
      fixture.detectChanges();
      const text = fixture.nativeElement.querySelector('.roll-text') as HTMLElement;
      expect(getComputedStyle(text).whiteSpace).toBe('nowrap');
      expect(getComputedStyle(text).textOverflow).toBe('ellipsis');
      expect(text.title).toContain('Eternal Frostbound Citadel Vanguard');
    });

    it('shows a missing piece as a one-line Missing tag', () => {
      component.toggleSet('berserker_rage');
      fixture.detectChanges();
      const tag = fixture.nativeElement.querySelector('#set-berserker_rage .item-placeholder .missing-tag') as HTMLElement;
      expect(tag).not.toBeNull();
      expect(tag.textContent!.trim()).toBe('Missing');
      expect(getComputedStyle(tag).whiteSpace).toBe('nowrap');
    });
  });

  describe('keyboard on set headers', () => {
    ['Enter', ' '].forEach(key => {
      it((key === ' ' ? 'Space' : key) + ' on a set header toggles it', () => {
        const id = component.getSets()[0].id;
        const header = fixture.nativeElement.querySelector('.set-header') as HTMLElement;
        const was = component.isExpanded(id);
        header.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        fixture.detectChanges();
        expect(component.isExpanded(id)).toBe(!was);
      });
    });
  });
});
