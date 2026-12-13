import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, NO_ERRORS_SCHEMA, SimpleChange } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CombatDisplayComponent } from './combat-display.component';
import { FxEvent } from '../combat-fx/combat-log';
import { FightEngine } from '../../engine/fight-engine';
import { FloatingTextComponent } from '../combat-fx/floating-text/floating-text.component';
import { FxBannerComponent } from '../combat-fx/fx-banner/fx-banner.component';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';

/** An Eager host: the OnPush card is checked only through its inputs and its own events, as in the app (a root fixture redraws always). */
@Component({
  selector: 'app-portrait-host',
  template: '<app-combat-display [monsterName]="name" phase="fighting"></app-combat-display>',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager
})
class PortraitHostComponent { name = 'Banshee'; }

describe('CombatDisplayComponent', () => {
  let fixture: ComponentFixture<CombatDisplayComponent>;
  let c: CombatDisplayComponent;
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [CombatDisplayComponent, PortraitHostComponent, FloatingTextComponent, FxBannerComponent, CompactNumberPipe],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(CombatDisplayComponent);
    c = fixture.componentInstance;
    c.monsterName = 'Banshee';
    c.playerMaxHP = 100; c.playerCurrentHP = 50; c.monsterMaxHP = 10; c.monsterCurrentHP = 10;
  });

  it('renders the fighting phase with portraits, no overlay', () => {
    c.phase = 'fighting';
    fixture.detectChanges();
    expect(el().querySelector('.recovering-overlay')).toBeNull();
    expect(el().querySelector('.monster-section img.portrait')!.getAttribute('src')).toContain('crt_banshee');
    expect(el().querySelector('.player-section img.portrait')!.getAttribute('src')).toContain('hero_warrior');
  });

  it('renders the recovering overlay with a countdown', () => {
    c.phase = 'recovering'; c.recoveryRemaining = 2.4;
    fixture.detectChanges();
    expect(el().querySelector('.recovering-overlay')!.textContent).toContain('2s');
  });

  it('names the killer and resume countdown in the overlay', () => {
    c.phase = 'recovering'; c.recoveryRemaining = 2;
    fixture.detectChanges();
    const txt = el().querySelector('.recovering-overlay')!.textContent!;
    expect(txt).toContain('Defeated by Banshee');
    expect(txt).toContain('Resuming in');
  });

  it('Skip button emits retryClicked', () => {
    c.phase = 'recovering'; c.recoveryRemaining = 2;
    let n = 0; c.retryClicked.subscribe(() => n++);
    fixture.detectChanges();
    (el().querySelector('.recovering-overlay .skip-btn') as HTMLButtonElement).click();
    expect(n).toBe(1);
  });

  it('renders the boss gate banner and boss frame', () => {
    c.isBossGated = true; c.gateBossName = 'Gnarlfang'; c.gateLevel = 25; c.monsterRarity = 'Boss';
    fixture.detectChanges();
    expect(el().querySelector('.gate-banner')!.textContent).toContain('defeat Gnarlfang to pass level 25');
    expect(el().querySelector('.monster-section.boss')).not.toBeNull();
    expect(el().querySelector('.boss-plate')).not.toBeNull();
  });

  it('shows the selected title under the hero name', () => {
    fixture.detectChanges();
    expect(el().querySelector('[data-test="hero-title"]')).toBeNull();
    c.title = 'Slayer of Gnolls';
    fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();
    expect(el().querySelector('[data-test="hero-title"]')!.textContent).toContain('Slayer of Gnolls');
  });

  it('logs new events once and shows a level-up banner', () => {
    const ev = [{ source: 'monster', damage: 118, wasCrit: true }];
    c.events = ev;
    fixture.detectChanges();
    fixture.detectChanges();
    expect(c.log).toEqual(['You hit Banshee for 118 (crit)']);
    c.playerLevel = 5; c.ngOnChanges({ playerLevel: new SimpleChange(0, 5, true) });
    c.playerLevel = 6; c.ngOnChanges({ playerLevel: new SimpleChange(5, 6, false) });
    fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();
    expect(el().querySelector('app-fx-banner')!.textContent).toContain('Level 6!');
    c.ngOnDestroy();
  });

  it('renders the log newest line first (column-reverse keeps it pinned to the bottom) and dims older lines', () => {
    c.phase = 'fighting';
    c.log = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9'];
    fixture.detectChanges();
    const lines = Array.from(el().querySelectorAll('.combat-log li')).map(li => li.textContent!.trim());
    expect(lines).toEqual(['l9', 'l8', 'l7', 'l6', 'l5', 'l4', 'l3', 'l2']);
    expect(el().querySelectorAll('.combat-log li.old').length).toBe(4);
    expect(el().querySelector('.combat-log li.old')!.textContent!.trim()).toBe('l5');
  });

  it('keeps names in a fixed header block so the portrait never moves', () => {
    c.phase = 'fighting'; c.monsterRarity = 'Boss';
    fixture.detectChanges();
    expect(el().querySelector('.monster-section .section-head .boss-plate')).not.toBeNull();
    expect(el().querySelector('.player-section .section-head .name')).not.toBeNull();
  });

  describe('monster portrait load state (fu-270)', () => {
    const mount = () => {
      const host = TestBed.createComponent(PortraitHostComponent);
      host.detectChanges();
      const img = () => (host.nativeElement as HTMLElement).querySelector('.monster-section img.portrait') as HTMLImageElement;
      return { host, img };
    };

    it('shows the loading state, then .loaded after the load event, and starts over for a fresh src (OnPush)', () => {
      const { host, img } = mount();
      expect(img().classList.contains('loading')).withContext('loading at first').toBeTrue();
      expect(img().classList.contains('loaded')).toBeFalse();
      img().dispatchEvent(new Event('load'));
      host.detectChanges();
      expect(img().classList.contains('loaded')).withContext('loaded after the event').toBeTrue();
      expect(img().classList.contains('loading')).toBeFalse();
      host.componentInstance.name = 'Timber Wolf';
      host.detectChanges();
      expect(img().getAttribute('src')).toContain('crt_timber_wolf');
      expect(img().classList.contains('loading')).withContext('loading again for the fresh src').toBeTrue();
      expect(img().classList.contains('loaded')).toBeFalse();
      img().dispatchEvent(new Event('load'));
      host.detectChanges();
      expect(img().classList.contains('loaded')).withContext('loaded for the fresh src').toBeTrue();
    });

    it('falls back once on error: old art first, then the failed mark, and no loop after that', () => {
      const { host, img } = mount();
      img().dispatchEvent(new Event('error'));
      host.detectChanges();
      expect(img().getAttribute('src')).toContain('monster_1.jfif');
      expect(img().classList.contains('loading')).withContext('the fallback art is loading').toBeTrue();
      img().dispatchEvent(new Event('error'));
      host.detectChanges();
      expect(img().classList.contains('failed')).withContext('second error shows the mark').toBeTrue();
      const blank = img().getAttribute('src');
      expect(blank).toContain('data:image/gif');
      img().dispatchEvent(new Event('error'));
      img().dispatchEvent(new Event('load'));
      host.detectChanges();
      expect(img().getAttribute('src')).withContext('src unchanged by further events').toBe(blank);
      expect(img().classList.contains('failed')).toBeTrue();
      expect(img().classList.contains('loaded')).toBeFalse();
    });

    it('logs no NG0956 across two new fights (no per-src @for)', () => {
      const warn = spyOn(console, 'warn');
      const { host } = mount();
      host.componentInstance.name = 'Timber Wolf';
      host.detectChanges();
      host.componentInstance.name = 'Treasure Goblin';
      host.detectChanges();
      const text = warn.calls.allArgs().map(a => a.join(' ')).join('\n');
      expect(text).not.toContain('NG0956');
    });
  });

  describe('wide-screen combat rules (fu-275, fu-278; stylesheet)', () => {
    const norm = (t: string) => t.replace(/\[_ng[a-z]+-[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
    const rules = (sel: string): { media: string; style: CSSStyleDeclaration }[] => {
      const out: { media: string; style: CSSStyleDeclaration }[] = [];
      const walk = (list: CSSRuleList, media: string) => {
        for (const r of Array.from(list)) {
          if (r instanceof CSSMediaRule) walk(r.cssRules, (media + ' ' + r.conditionText).trim());
          else if (r instanceof CSSStyleRule && r.selectorText.split(',').map(norm).includes(sel)) out.push({ media, style: r.style });
        }
      };
      for (const sheet of Array.from(document.styleSheets)) { try { walk(sheet.cssRules, ''); } catch { /* cross-origin sheet */ } }
      return out;
    };
    const wide = '(min-width: 1600px)';
    const val = (sel: string, prop: string) => rules(sel).filter(r => r.media === wide).map(r => r.style.getPropertyValue(prop)).pop();

    it('from min-width 1600px the grid is 1fr 2fr 1fr and both cards centre vertically', () => {
      const cols = val('.combat-container', 'grid-template-columns') ?? '';
      const frs = Array.from(cols.matchAll(/(\d+(?:\.\d+)?)fr/g)).map(m => Number(m[1]));
      expect(frs).toEqual([1, 2, 1]);
      expect(val('.combat-container > .player-section', 'align-self')).toBe('center');
      expect(val('.combat-container > .monster-section', 'align-self')).toBe('center');
    });

    it('from min-width 1600px the recovery overlay countdown is 44px', () => {
      expect(val('.recovering-overlay .countdown', 'font-size')).toBe('44px');
    });

    it('below 1600px (e.g. 1440) no rule sets the 1fr 2fr 1fr grid: it only exists under min-width 1600px', () => {
      const withGrid = rules('.combat-container').filter(r => r.style.getPropertyValue('grid-template-columns').includes('2fr'));
      expect(withGrid.length).toBeGreaterThan(0);
      expect(withGrid.every(r => r.media === wide)).toBeTrue();
    });
  });

  describe('1400-1599 grid, >=1400 log font and tall-row rules (fu-281; stylesheet)', () => {
    const norm = (t: string) => t.replace(/\[_ng[a-z]+-[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
    const rules = (sel: string): { media: string; style: CSSStyleDeclaration }[] => {
      const out: { media: string; style: CSSStyleDeclaration }[] = [];
      const walk = (list: CSSRuleList, media: string) => {
        for (const r of Array.from(list)) {
          if (r instanceof CSSMediaRule) walk(r.cssRules, (media + ' ' + r.conditionText).trim());
          else if (r instanceof CSSStyleRule && r.selectorText.split(',').map(norm).includes(sel)) out.push({ media, style: r.style });
        }
      };
      for (const sheet of Array.from(document.styleSheets)) { try { walk(sheet.cssRules, ''); } catch { /* cross-origin sheet */ } }
      return out;
    };
    const has = (media: string, re: RegExp) => re.test(media);
    const cardH = () => rules('.combat-display-container.combat-display-container').filter(r => r.style.getPropertyValue('--card-h').trim() !== '');

    it('1400-1599: cards are 140px and the log column is 1fr', () => {
      const r = rules('.combat-container').filter(x => has(x.media, /min-width:\s*1400px/) && has(x.media, /max-width:\s*1599px/)).pop();
      expect(r).toBeDefined();
      const cols = (r!.style.getPropertyValue('grid-template-columns') ?? '').trim().split(/\s+(?![^(]*\))/);
      expect(cols.length).toBe(3);
      expect(cols[0]).toBe('140px');
      expect(cols[2]).toBe('140px');
      expect(cols[1]).toMatch(/1fr/);
    });

    it('from 1400px the log font is a clamp from 13px to 15px', () => {
      const r = rules('.log-section .combat-log').filter(x => has(x.media, /min-width:\s*1400px/)).pop();
      expect(r).toBeDefined();
      const fs = r!.style.getPropertyValue('font-size');
      expect(fs).toContain('clamp');
      expect(fs).toContain('13px');
      expect(fs).toContain('15px');
      // fu-284: pin the anchors: min 13px, max 15px, the slope leaves 13px at 1760px wide and reaches 15px by 2560px.
      // Serialisation-tolerant: Chrome simplifies calc(13px + (100vw - 1760px) * 0.0025) to "8.6px + 0.25vw".
      let a = NaN, b = NaN, lo = NaN, hi = NaN;
      const simple = /clamp\(\s*([\d.]+)px\s*,\s*(?:calc\()?\s*(-?[\d.]+)px\s*\+\s*([\d.]+)vw\s*\)?\s*,\s*([\d.]+)px\s*\)/.exec(fs);
      const full = /clamp\(\s*([\d.]+)px\s*,\s*calc\(\s*([\d.]+)px\s*\+\s*\(\s*100vw\s*-\s*([\d.]+)px\s*\)\s*\*\s*([\d.]+)\s*\)\s*,\s*([\d.]+)px\s*\)/.exec(fs);
      if (simple) { lo = +simple[1]; a = +simple[2]; b = +simple[3] / 100; hi = +simple[4]; }
      else if (full) { lo = +full[1]; b = +full[4]; a = +full[2] - +full[3] * b; hi = +full[5]; }
      expect(Number.isNaN(a)).withContext('clamp shape: ' + fs).toBeFalse();
      expect(lo).toBe(13);
      expect(hi).toBe(15);
      expect((13 - a) / b).withContext('width where the slope leaves 13px').toBeCloseTo(1760, 0);
      expect((15 - a) / b).withContext('width where the slope reaches 15px').toBeCloseTo(2560, 0);
    });

    it('the tall-row --card-h rule needs min-width 1600px AND min-height 1000px and caps at 480px', () => {
      const tall = cardH().filter(x => has(x.media, /min-height:\s*1000px/));
      expect(tall.length).toBeGreaterThan(0);
      for (const r of tall) {
        expect(has(r.media, /min-width:\s*1600px/)).toBeTrue();
        expect(r.style.getPropertyValue('--card-h')).toContain('480px');
      }
    });

    // fu-284: at 1920x1080 and 2560x1440 the cards sit at the top of the row (not centred in a tall one).
    it('from 1600px wide and 1000px tall the player and monster cards are top-anchored', () => {
      const r = rules('.combat-container > .player-section').filter(x => has(x.media, /min-height:\s*1000px/) && has(x.media, /min-width:\s*1600px/)).pop();
      expect(r).toBeDefined();
      expect(r!.style.getPropertyValue('align-self')).toBe('start');
      const m = rules('.combat-container > .monster-section').filter(x => has(x.media, /min-height:\s*1000px/) && has(x.media, /min-width:\s*1600px/)).pop();
      expect(m!.style.getPropertyValue('align-self')).toBe('start');
    });

    it('no rule sets --card-h under a condition without min-width 1600px', () => {
      const bad = cardH().filter(x => x.media !== '' && !has(x.media, /min-width:\s*1600px/));
      expect(bad.map(x => x.media)).toEqual([]);
    });
  });

  describe('gated layout and per-banner log gaps (fu-144)', () => {
    const norm = (t: string) => t.replace(/\[_ng[a-z]+-[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
    /** Rules whose normalised selector equals sel, with their enclosing @media conditions, read from the live stylesheets. */
    const rules = (sel: string): { media: string; style: CSSStyleDeclaration }[] => {
      const out: { media: string; style: CSSStyleDeclaration }[] = [];
      const walk = (list: CSSRuleList, media: string) => {
        for (const r of Array.from(list)) {
          if (r instanceof CSSMediaRule) walk(r.cssRules, media + ' ' + r.conditionText);
          else if (r instanceof CSSStyleRule) {
            if (r.selectorText.split(',').map(norm).includes(sel)) out.push({ media: media.trim(), style: r.style });
          }
        }
      };
      for (const sheet of Array.from(document.styleSheets)) { try { walk(sheet.cssRules, ''); } catch { /* cross-origin sheet */ } }
      return out;
    };
    /** Value of prop in the rule for sel that sits directly under @media (min-width: 769px). */
    const base = (sel: string, prop: string) =>
      rules(sel).filter(r => r.media === '(min-width: 769px)').map(r => r.style.getPropertyValue(prop)).pop();
    const mq = (q: string) => window.matchMedia(q).matches;
    const gateRows = '.combat-display-container:has(.gate-banner)';
    const gate = () => { c.isBossGated = true; c.gateBossName = 'Gnarlfang'; c.gateLevel = 25; };

    it('gate banner: rows are 280px 112px and the panel row moves down 38px (stylesheet)', () => {
      expect(base(gateRows, 'grid-template-rows')).toBe('280px minmax(112px, auto)');
      expect(base(gateRows + ' .combat-container', 'margin-top')).toBe('38px');
    });

    it('gate banner: the tall (min-height 900px) rows are 318px 150px and the narrow (max-width 1100px) rows are auto auto (stylesheet, fu-147)', () => {
      const rowsUnder = (media: string) => rules(gateRows).filter(r => r.media === media).map(r => r.style.getPropertyValue('grid-template-rows')).pop();
      expect(rowsUnder('(min-width: 769px) (min-height: 900px)')).toBe('calc(var(--card-h) + 38px) minmax(150px, auto)');
      expect(rowsUnder('(min-width: 769px) (max-width: 1100px)')).toBe('auto auto');
    });

    it('tall screens (min-height 900px): the card height follows --card-h (280px to 520px) and the rows use it (stylesheet, fu-252)', () => {
      const tall = (sel: string, prop: string) =>
        rules(sel).filter(r => r.media === '(min-height: 900px)').map(r => r.style.getPropertyValue(prop)).pop();
      expect((tall('.combat-display-container', '--card-h') ?? '').trim()).toBe('clamp(280px, calc(100vh - 560px), 520px)');
      expect(tall('.combat-display-container', 'grid-template-rows')).toBe('var(--card-h) auto');
      expect(tall('.combat-container', 'height')).toBe('var(--card-h)');
    });

    it('gate banner: computed margin 38px, and rows 280px 112px where the base band applies', () => {
      if (!mq('(min-width: 769px)')) { pending('window narrower than 769px: the gated rules do not apply'); return; }
      gate(); fixture.detectChanges();
      document.body.appendChild(el());
      try {
        expect(getComputedStyle(el().querySelector('.combat-container')!).marginTop).toBe('38px');
        if (!mq('(min-width: 1101px) and (max-height: 899px)')) return; // the tall (318px 150px) and narrow (auto auto) rows are covered by the stylesheet spec below (fu-147)
        const rows = getComputedStyle(el().querySelector('.combat-display-container')!).gridTemplateRows.split(' ');
        expect(rows).toEqual(['280px', '112px']);
      } finally { el().remove(); }
    });

    for (const [kind, text, px] of [['levelup', 'Level 6!', '36px'], ['zone', 'Zone 3', '56px'], ['boss', 'Boss down', '56px']] as const) {
      const sel = '.combat-display-container:has(.fx-banner .banner' + (kind === 'levelup' ? '' : '-' + kind) + ') .combat-log';
      it('log gap under the ' + kind + ' banner is ' + px + ' (stylesheet)', () => {
        expect(base(sel, 'margin-top')).toBe(px);
      });
      it('log gap under the ' + kind + ' banner is ' + px + ' with the gate banner present (computed)', () => {
        if (!mq('(min-width: 769px) and (max-width: 1440px)')) { pending('window outside 769-1440px: the gaps differ above 1440px'); return; }
        gate(); c.banner = { text, icon: '', kind }; fixture.detectChanges();
        document.body.appendChild(el());
        try { expect(getComputedStyle(el().querySelector('.combat-log')!).marginTop).toBe(px); }
        finally { el().remove(); }
      });
    }
  });

  describe('defeat overlay backdrop', () => {
    const attached = (fn: () => void) => {
      document.body.appendChild(el());
      try { fn(); } finally { el().remove(); }
    };

    it('defeated: overlay has a solid backdrop and the log is hidden', () => {
      c.phase = 'recovering'; c.recoveryRemaining = 2;
      fixture.detectChanges();
      attached(() => {
        const overlay = el().querySelector('.recovering-overlay') as HTMLElement;
        expect(overlay).not.toBeNull();
        expect(getComputedStyle(overlay).backgroundColor).toBe('rgb(15, 23, 42)');
        expect(el().querySelector('.log-section')!.classList).toContain('defeated');
        expect(getComputedStyle(el().querySelector('.combat-log')!).visibility).toBe('hidden');
      });
    });

    it('defeated: the log is hidden even when it precedes the overlay in the DOM', () => {
      c.phase = 'recovering'; c.recoveryRemaining = 2;
      fixture.detectChanges();
      const section = el().querySelector('.log-section')!;
      section.appendChild(el().querySelector('.recovering-overlay')!);
      attached(() => {
        expect(getComputedStyle(el().querySelector('.combat-log')!).visibility).toBe('hidden');
      });
    });

    it('normal: no overlay and the log is visible', () => {
      c.phase = 'fighting';
      fixture.detectChanges();
      attached(() => {
        expect(el().querySelector('.recovering-overlay')).toBeNull();
        expect(el().querySelector('.log-section')!.classList).not.toContain('defeated');
        expect(getComputedStyle(el().querySelector('.combat-log')!).visibility).toBe('visible');
      });
    });
  });

  describe('floating numbers (fu-221 r2)', () => {
    // Reads the stylesheet rules (Karma's viewport is narrow): numbers start under the portrait and drift down.
    it('the float rule starts at top 100% with the fu221-float-down animation, whose keyframes end translated downward', () => {
      c.phase = 'fighting';
      fixture.detectChanges();
      let top = '';
      let anim = '';
      let keyframesTo = '';
      const strip = (s: string) => s.replace(/\[_ng[a-z]+-[a-z0-9-]+\]/g, '').replace(/\s+/g, ' ').trim();
      const walk = (rules: CSSRuleList) => {
        Array.from(rules).forEach(r => {
          if (r instanceof CSSKeyframesRule) {
            if (r.name.endsWith('fu221-float-down')) {
              const to = Array.from(r.cssRules).find(k => (k as CSSKeyframeRule).keyText === '100%' || (k as CSSKeyframeRule).keyText === 'to') as CSSKeyframeRule | undefined;
              keyframesTo = to ? to.style.transform : '';
            }
            return;
          }
          const sr = r as CSSStyleRule;
          if (sr.selectorText && strip(sr.selectorText).endsWith('app-floating-text .fx-wrap .float') && sr.style.top) {
            top = sr.style.top;
            anim = sr.style.animationName;
          }
          const nested = (r as CSSGroupingRule).cssRules;
          if (nested) { walk(nested); }
        });
      };
      Array.from(document.styleSheets).forEach(s => { try { walk(s.cssRules); } catch { /* cross-origin sheet */ } });
      expect(top).withContext('float rule found').toBe('100%');
      // Emulated encapsulation prefixes the animation name with `_ngcontent-<id>_`.
      expect(anim.endsWith('fu221-float-down')).withContext('animation-name ' + anim).toBeTrue();
      const m = /translate\(\s*-50%\s*,\s*([\d.]+)px\s*\)/.exec(keyframesTo);
      expect(m).withContext('keyframes end transform ' + keyframesTo).not.toBeNull();
      expect(parseFloat(m![1])).toBeGreaterThan(0);
    });
  });

  describe('fu-231 stylesheet rules', () => {
    const strip = (s: string) => s.replace(/\[_ng[a-z]+-[a-z0-9-]+\]/g, '').replace(/\s+/g, ' ').trim();
    // Style rules whose stripped selector passes `match`, at top level (media null) or inside the given @media condition.
    const find = (match: (sel: string) => boolean, media: string | null): CSSStyleRule[] => {
      const found: CSSStyleRule[] = [];
      const walk = (list: CSSRuleList, cur: string | null) => {
        Array.from(list).forEach(r => {
          if (r instanceof CSSKeyframesRule) { return; }
          const sr = r as CSSStyleRule;
          if (sr.selectorText && cur === media && match(strip(sr.selectorText))) { found.push(sr); }
          const nested = (r as CSSGroupingRule).cssRules;
          if (nested) { walk(nested, r instanceof CSSMediaRule ? r.conditionText : cur); }
        });
      };
      Array.from(document.styleSheets).forEach(s => { try { walk(s.cssRules, null); } catch { /* cross-origin sheet */ } });
      return found;
    };

    it('hides every float but the newest', () => {
      c.phase = 'fighting';
      fixture.detectChanges();
      const r = find(s => s.endsWith('app-floating-text .fx-wrap .float:not(:last-child)'), null);
      expect(r.length).withContext('older-floats rule').toBeGreaterThan(0);
      expect(r[r.length - 1].style.visibility).toBe('hidden');
    });

    it('compacts the item filter container inside @media (max-height: 820px)', () => {
      c.phase = 'fighting';
      fixture.detectChanges();
      const r = find(s => s.endsWith('.filter-area app-item-filter .container'), '(max-height: 820px)');
      expect(r.length).withContext('compact container rule in the media block').toBeGreaterThan(0);
      const st = r[r.length - 1].style;
      expect(st.paddingTop).toBe('2px');
      expect(st.paddingLeft).toBe('6px');
      expect(st.columnGap).toBe('4px');
      expect(st.rowGap).toBe('1px');
    });

    // fu-268 (fu-271): the short card (1366x768) fits its content only with these rules (combat-display.log.css).
    it('fits the short player card: 24px skill slot and 86px portraits under 1440x899', () => {
      c.phase = 'fighting';
      fixture.detectChanges();
      const media = '(max-width: 1440px) and (max-height: 899px)';
      const slot = find(s => s.endsWith('.player-section .skill-slot'), media);
      expect(slot.length).withContext('skill slot rule in the media block').toBeGreaterThan(0);
      expect(slot[slot.length - 1].style.height).toBe('24px');
      const pic = find(s => s.includes('.player-section .portrait') && s.includes('.monster-section .portrait'), media);
      expect(pic.length).withContext('portrait rule in the media block').toBeGreaterThan(0);
      expect(pic[pic.length - 1].style.width).toBe('86px');
      expect(pic[pic.length - 1].style.height).toBe('86px');
    });

    it('lifts the monster float 6px clear of the HP bar at every width (fu-272)', () => {
      c.phase = 'fighting';
      fixture.detectChanges();
      const r = find(s => s.endsWith('.monster-section app-floating-text .fx-wrap .float'), null);
      expect(r.length).withContext('top-level monster float rule').toBeGreaterThan(0);
      expect(r[r.length - 1].style.marginTop).toBe('-6px');
    });
  });

  describe('layout rows (fu-216)', () => {
    // Reads the stylesheet rules, not computed style: the Karma viewport (<= 1100px wide) always picks the
    // `auto auto` media rule, so computed style never sees the base or min-height: 900px rules under test.
    it('row 2 sizes to its content (plain auto, no minmax floor) in the base and tall-screen rules', () => {
      c.phase = 'fighting';
      fixture.detectChanges();
      const found: { text: string; rows: string }[] = [];
      const walk = (rules: CSSRuleList) => {
        Array.from(rules).forEach(r => {
          const sr = r as CSSStyleRule;
          if (sr.selectorText && sr.selectorText.startsWith('.combat-display-container') && !sr.selectorText.includes(':has(') && sr.style.gridTemplateRows) {
            found.push({ text: sr.selectorText, rows: sr.style.gridTemplateRows });
          }
          const nested = (r as CSSGroupingRule).cssRules;
          if (nested) { walk(nested); }
        });
      };
      Array.from(document.styleSheets).forEach(s => { try { walk(s.cssRules); } catch { /* cross-origin sheet */ } });
      expect(found.length).toBeGreaterThanOrEqual(3);
      found.forEach(f => {
        expect(f.rows).not.toContain('minmax');
        expect(f.rows.trim().endsWith(' auto')).toBeTrue();
      });
    });
  });
});

// The component is OnPush. A root fixture's detectChanges always redraws it, so it is wrapped in an Eager
// (Default CD) host: only an input change or a markForCheck inside the component redraws it here.
@Component({
  selector: 'app-onpush-host',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<app-combat-display [monsterName]="monsterName" [playerMaxHP]="100" [playerCurrentHP]="hp"
    [events]="events" [phase]="phase" [recoveryRemaining]="remaining" [playerLevel]="level"></app-combat-display>`
})
class OnPushHostComponent {
  monsterName = 'Banshee';
  hp = 50;
  events: FxEvent[] = [];
  phase = 'fighting';
  remaining = 3;
  level = 1;
}

describe('CombatDisplayComponent OnPush refresh (fu-244)', () => {
  let fixture: ComponentFixture<OnPushHostComponent>;
  let host: OnPushHostComponent;
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [CombatDisplayComponent, OnPushHostComponent, FloatingTextComponent, FxBannerComponent, CompactNumberPipe],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(OnPushHostComponent);
    host = fixture.componentInstance;
  });

  it('redraws the HP bar text and the recovering countdown when the parent changes the inputs', () => {
    fixture.detectChanges();
    expect(el().querySelector('.player-section .bar-text')!.textContent).toContain('50');
    host.hp = 20;
    fixture.detectChanges();
    expect(el().querySelector('.player-section .bar-text')!.textContent).toContain('20 / 100');
    host.phase = 'recovering';
    fixture.detectChanges();
    expect(el().querySelector('.recovering-overlay')!.textContent).toContain('3s');
    host.remaining = 1;
    fixture.detectChanges();
    expect(el().querySelector('.recovering-overlay')!.textContent).toContain('1s');
  });

  it('shows a new combat event pushed in place (same array reference) in the log', () => {
    fixture.detectChanges();
    expect(el().querySelector('.combat-log li.empty')).not.toBeNull();
    const before = host.events;
    host.events.push({ source: 'monster', damage: 7, wasCrit: false });
    expect(host.events).toBe(before);
    fixture.detectChanges();
    const lines = Array.from(el().querySelectorAll('.combat-log li:not(.empty)')).map(li => li.textContent!.trim());
    expect(lines).toEqual(['You hit Banshee for 7']);
    host.events.push({ source: 'player', damage: 3, wasCrit: false });
    fixture.detectChanges();
    expect(el().querySelectorAll('.combat-log li:not(.empty)').length).toBe(2);
  });

  it('clears the level-up banner when its timer fires, without any parent change', fakeAsync(() => {
    fixture.detectChanges();
    host.level = 2;
    fixture.detectChanges();
    expect(el().querySelector('app-fx-banner')!.textContent).toContain('Level 2!');
    tick(2600);
    fixture.detectChanges();
    expect(el().querySelector('app-fx-banner')!.textContent).not.toContain('Level 2!');
    flush();
  }));
});

describe('CombatDisplayComponent log: fight divider and overkill clamp (fu-259)', () => {
  let fixture: ComponentFixture<CombatDisplayComponent>;
  let c: CombatDisplayComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [CombatDisplayComponent, FloatingTextComponent, FxBannerComponent, CompactNumberPipe],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(CombatDisplayComponent);
    c = fixture.componentInstance;
    c.monsterName = 'Banshee';
    c.events = [];
    fixture.detectChanges();
  });

  it('marks each new fight (a fresh, shorter events array) with a divider line', () => {
    c.events = [{ source: 'player', damage: 30, wasCrit: false }, { source: 'monster', damage: 9, wasCrit: false }];
    fixture.detectChanges();
    c.monsterName = 'Ghoul';
    c.events = [];
    fixture.detectChanges();
    c.events.push({ source: 'monster', damage: 5, wasCrit: false });
    fixture.detectChanges();
    expect(c.log.filter(l => l.includes('New fight')).length).toBe(1);
    expect(c.log[c.log.length - 2]).toContain('New fight: Ghoul');
    expect(c.log[c.log.length - 1]).toBe('You hit Ghoul for 5');
  });

  it('fu-266: the divider line gets the div class, ordinary lines do not', () => {
    c.events = [{ source: 'monster', damage: 9 }];
    fixture.detectChanges();
    c.events = [];
    fixture.detectChanges();
    c.events.push({ source: 'monster', damage: 5 });
    fixture.detectChanges();
    const lis = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.combat-log li'));
    const div = lis.filter(li => li.classList.contains('div'));
    expect(div.length).toBe(1);
    expect(div[0].textContent).toContain('New fight');
  });

  it('fu-266: only the killing hit carries the kill tag', () => {
    c.monsterMaxHP = 20; c.monsterCurrentHP = 0;
    c.events = [{ source: 'monster', damage: 8 }, { source: 'monster', damage: 12, killed: true }, { source: 'player', damage: 3 }];
    fixture.detectChanges();
    expect(c.log).toContain('You hit Banshee for 12 (kill)');
    expect(c.log).toContain('You hit Banshee for 8');
    expect(c.log.filter(l => l.includes('(kill)')).length).toBe(1);
  });

  it('fu-266: the tag follows e.killed, not the monster HP', () => {
    c.monsterMaxHP = 20; c.monsterCurrentHP = 0;
    c.events = [{ source: 'monster', damage: 12 }];
    fixture.detectChanges();
    expect(c.log.filter(l => l.includes('(kill)')).length).toBe(0);
    c.monsterCurrentHP = 15;
    c.events.push({ source: 'monster', damage: 5, killed: true });
    fixture.detectChanges();
    expect(c.log).toContain('You hit Banshee for 5 (kill)');
  });

  it('fu-266: engine: only the killing hit carries killed', () => {
    const raw = (hp: number) => ({
      maxHp: hp, currentHp: hp, critChance: 0,
      takeDamage(d: number) { this.currentHp = Math.max(0, this.currentHp - d); return d; }
    });
    const engine = new FightEngine({
      player: raw(100), monster: raw(30),
      playerAttacks: [{ minDmg: 10, maxDmg: 10, attSpd: 1 }],
      monsterAttacks: [{ minDmg: 1, maxDmg: 1, attSpd: 1000 }],
      affixes: []
    });
    const hits = engine.runToEnd().filter(e => e.type === 'attack' && e.source === 'player') as { killed?: boolean }[];
    expect(hits.length).toBe(3);
    expect(hits.map(h => h.killed === true)).toEqual([false, false, true]);
    expect(hits[0].killed).toBeUndefined();
  });

  it('fu-265: portrait load adds loaded; error swaps to the fallback once only', () => {
    c.phase = 'fighting';
    fixture.detectChanges();
    const img = () => (fixture.nativeElement as HTMLElement).querySelector('.monster-section img.portrait') as HTMLImageElement;
    img().dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(img().classList.contains('loaded')).toBeTrue();
    // a fresh src (new monster) starts over; its first error swaps to the fallback, a second one does not loop
    c.monsterName = 'Timber Wolf';
    fixture.detectChanges();
    expect(img().classList.contains('loaded')).withContext('fresh src is not loaded yet').toBeFalse();
    img().dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(img().getAttribute('src')).toContain('monster_1.jfif');
    img().dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(img().getAttribute('src')).withContext('second error does not loop').not.toContain('monster_1.jfif');
    expect(img().classList.contains('failed')).toBeTrue();
  });

  it('adds no divider when the events array is only trimmed at the cap', () => {
    c.events = [{ damage: 1, source: 'monster' }, { damage: 2, source: 'monster' }];
    fixture.detectChanges();
    c.events = [...c.events.slice(1), { damage: 3, source: 'monster' }];
    fixture.detectChanges();
    expect(c.log.filter(l => l.includes('New fight')).length).toBe(0);
  });

  it('engine: a killing blow reports only the HP the target had left', () => {
    // takeDamage reports the full roll even when it overkills (like the real Player).
    const raw = (hp: number) => ({
      maxHp: hp, currentHp: hp, critChance: 0,
      takeDamage(d: number) { this.currentHp = Math.max(0, this.currentHp - d); return d; }
    });
    const engine = new FightEngine({
      player: raw(100), monster: raw(30),
      playerAttacks: [{ minDmg: 15_800_000, maxDmg: 15_800_000, attSpd: 1 }],
      monsterAttacks: [{ minDmg: 1, maxDmg: 1, attSpd: 0.01 }],
      affixes: []
    });
    const events = engine.runToEnd();
    const kill = events.filter(e => e.type === 'attack' && e.source === 'player').pop() as { damage: number };
    expect(kill.damage).toBe(30);
  });
});

describe('CombatDisplayComponent visible log lines (fu-263 r3)', () => {
  let listener: ((e: { matches: boolean }) => void) | null;
  function make(matches: boolean): CombatDisplayComponent {
    listener = null;
    spyOn(window, 'matchMedia').and.returnValue({
      matches,
      addEventListener: (_: string, l: (e: { matches: boolean }) => void) => { listener = l; },
      removeEventListener: () => { listener = null; }
    } as unknown as MediaQueryList);
    TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [CombatDisplayComponent, FloatingTextComponent, FxBannerComponent, CompactNumberPipe],
      schemas: [NO_ERRORS_SCHEMA]
    });
    const c = TestBed.createComponent(CombatDisplayComponent).componentInstance;
    c.log = Array.from({ length: 20 }, (_, i) => 'line ' + i);
    return c;
  }

  it('shows 8 lines when the screen is not tall', () => {
    expect(make(false).visibleLog.length).toBe(8);
  });

  it('shows 18 lines on a tall screen', () => {
    expect(make(true).visibleLog.length).toBe(18);
  });

  it('switches when the media query changes', () => {
    const c = make(false);
    listener!({ matches: true });
    expect(c.visibleLog.length).toBe(18);
    listener!({ matches: false });
    expect(c.visibleLog.length).toBe(8);
  });
});
