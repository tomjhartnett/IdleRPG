import { test, expect, Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { unlockAllFeatures, skipTutorials, startCombat, waitForPhase, phase, setSpeed, gotoPage, regionRects, REGIONS, Rect, nextFrames } from './helpers';

const baseline = JSON.parse(fs.readFileSync(path.join(__dirname, 'baseline', 'master-rects.json'), 'utf8'));

// Tolerances (documented in the handoff).
const SHIFT_PX = 2;          // region may move/resize at most this much between phases
const PLACEMENT_FRAC = 0.15; // region within 15% of viewport size of master's rect

test.beforeEach(async ({ page }) => {
  await startCombat(page);
});

async function pageOverflow(page: Page) {
  return page.evaluate(() => ({
    sh: document.documentElement.scrollHeight, ih: window.innerHeight,
    sw: document.documentElement.scrollWidth, iw: window.innerWidth,
    bsh: document.body.scrollHeight,
  }));
}

function expectNoPageScroll(o: { sh: number; ih: number; sw: number; iw: number; bsh: number }) {
  expect(o.sh, `page scrollHeight ${o.sh} vs innerHeight ${o.ih}`).toBeLessThanOrEqual(o.ih + 1);
  expect(o.sw, `page scrollWidth ${o.sw} vs innerWidth ${o.iw}`).toBeLessThanOrEqual(o.iw + 1);
}

const NG = "window.ng.getComponent(document.querySelector('app-next-goal'))";

/** Unlock every feature through the debug API so each gated page has its header button. */
async function unlockAll(page: Page) {
  await page.evaluate(`(() => { const c = ${NG}; c.player.player.level = 80; c.features.unlockAll(); c.refresh(); })()`);
  await expect(page.locator('app-header button[aria-label*="Prestige"]').first()).toBeVisible();
}

const LONG = 'Defeat an extraordinarily long-named monster in the deepest zone of the world while wearing only common items and never once drinking a potion. '.repeat(2);

test.describe('no page scroll', () => {
  test('combat screen, in combat', async ({ page }) => {
    await setSpeed(page, 1);
    await waitForPhase(page, 'fighting');
    expectNoPageScroll(await pageOverflow(page));
  });

  test('combat screen, out of combat (prize / recovering)', async ({ page }) => {
    await setSpeed(page, 5);
    await waitForPhase(page, ['won', 'recovering', 'awaitingLoot']);
    await nextFrames(page, 8);
    expectNoPageScroll(await pageOverflow(page));
  });

  for (const [label, name] of [['Journal', 'Journal'], ['Bestiary', 'Bestiary'], ['Skills', 'Skills'], ['Item Sets', 'Sets'], ['Research', 'Research'], ['Relics', 'Relics'], ['Prestige', 'Prestige'], ['Smithing', 'Smithing']]) {
    test(`${name} page`, async ({ page }) => {
      await unlockAll(page);
      const btn = page.locator(`app-header button[aria-label*="${label}"]`).first();
      await btn.click();
      await expect(btn).toHaveClass(/active/);
      expectNoPageScroll(await pageOverflow(page));
    });
  }
});

test('images are not cut off', async ({ page }) => {
  await setSpeed(page, 5);
  await waitForPhase(page, ['won', 'recovering', 'awaitingLoot']);
  const bad = await page.evaluate(() => {
    const roots = ['app-header', 'app-combat-display', 'app-inventory', 'app-loot-feed', '.left-panel', 'app-player-stats'];
    const problems: string[] = [];
    const vw = window.innerWidth, vh = window.innerHeight;
    const seen = new Set<Element>();
    for (const sel of roots) {
      document.querySelectorAll(`${sel} img`).forEach((img: Element) => {
        if (seen.has(img)) return; seen.add(img);
        const el = img as HTMLImageElement;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || getComputedStyle(el).visibility === 'hidden' || getComputedStyle(el).display === 'none') return;
        const id = `${sel} img.${el.className || '(no class)'}[${(el.getAttribute('src') || '').split('/').pop()}]`;
        // viewport containment
        if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) problems.push(`${id} outside viewport ${JSON.stringify([r.left, r.top, r.right, r.bottom].map(Math.round))}`);
        // clipping ancestors
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const cs = getComputedStyle(p);
          if (cs.overflow === 'visible' && cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
          const pr = p.getBoundingClientRect();
          if (r.left < pr.left - 1 || r.top < pr.top - 1 || r.right > pr.right + 1 || r.bottom > pr.bottom + 1) {
            problems.push(`${id} clipped by <${p.tagName.toLowerCase()}.${p.className}>`);
            break;
          }
        }
        // aspect handling
        const fit = getComputedStyle(el).objectFit;
        if (el.naturalWidth && el.naturalHeight && fit !== 'contain' && fit !== 'scale-down') {
          const natural = el.naturalWidth / el.naturalHeight, shown = r.width / r.height;
          if (Math.abs(shown - natural) / natural > 0.02) problems.push(`${id} aspect ${shown.toFixed(2)} vs natural ${natural.toFixed(2)} with object-fit:${fit}`);
        }
      });
    }
    return problems;
  });
  expect(bad, bad.join('\n')).toEqual([]);
});

for (const unlocked of [false, true]) test(`no layout shift between fighting, won, recovering and idle${unlocked ? ' (all features unlocked)' : ''}`, async ({ page }) => {
  test.setTimeout(150_000);
  if (unlocked) await unlockAllFeatures(page);
  await setSpeed(page, 5);
  const samples: { phase: string; rects: Record<string, Rect | null> }[] = [];
  const end = Date.now() + 20_000;
  while (Date.now() < end) {
    samples.push({ phase: await phase(page), rects: await regionRects(page) });
    await nextFrames(page, 9);
  }
  const phases = Array.from(new Set(samples.map(s => s.phase)));
  const watched = ['stats', 'inventory', 'prize', 'combatArea', 'playerPortrait', 'monsterPortrait', 'combatLog', 'encounter'];
  const problems: string[] = [];
  for (const k of watched) {
    const vals = samples.map(s => s.rects[k]);
    const present = vals.filter(Boolean) as Rect[];
    if (present.length !== vals.length) {
      const byPhase = phases.map(p => `${p}:${samples.filter(s => s.phase === p && s.rects[k]).length}/${samples.filter(s => s.phase === p).length}`).join(' ');
      problems.push(`${k} appears/disappears (${byPhase})`);
      if (!present.length) continue;
    }
    for (const f of ['x', 'y', 'w', 'h'] as const) {
      const lo = Math.min(...present.map(r => r[f])), hi = Math.max(...present.map(r => r[f]));
      if (hi - lo > SHIFT_PX) problems.push(`${k}.${f} varies ${lo}..${hi}`);
    }
  }
  expect(problems, `phases seen: ${phases.join(',')}\n` + problems.join('\n')).toEqual([]);
});

test('quest / goal text is readable and on screen', async ({ page }) => {
  const res = await page.evaluate(() => {
    const parse = (c: string) => { const m = c.match(/[\d.]+/g)!.map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
    const lum = (c: { r: number; g: number; b: number }) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    const bgOf = (el: Element) => {
      let base = { r: 255, g: 255, b: 255 };
      const layers: { r: number; g: number; b: number; a: number }[] = [];
      for (let p: Element | null = el; p; p = p.parentElement) {
        const cs = getComputedStyle(p);
        const c = parse(cs.backgroundColor);
        if (c.a > 0) layers.push(c);
        if (c.a >= 1) break;
      }
      let out = base;
      for (const l of layers.reverse()) out = { r: l.r * l.a + out.r * (1 - l.a), g: l.g * l.a + out.g * (1 - l.a), b: l.b * l.a + out.b * (1 - l.a) };
      return out;
    };
    const problems: string[] = [];
    const vw = window.innerWidth, vh = window.innerHeight;
    const roots = Array.from(document.querySelectorAll('app-next-goal, app-header [class*="bounty" i], app-header [class*="quest" i], app-header [class*="goal" i]'));
    let checked = 0;
    for (const root of roots) {
      const leaves = [root, ...Array.from(root.querySelectorAll('*'))].filter(e => Array.from(e.childNodes).some(n => n.nodeType === 3 && (n.textContent || '').trim()));
      for (const el of leaves as HTMLElement[]) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        checked++;
        const cs = getComputedStyle(el);
        const id = `<${el.tagName.toLowerCase()}.${el.className}> "${(el.textContent || '').trim().slice(0, 30)}"`;
        if (r.left < 0 || r.top < 0 || r.right > vw + 1 || r.bottom > vh + 1) problems.push(`${id} off screen ${JSON.stringify([r.left, r.top, r.right, r.bottom].map(Math.round))}`);
        if (el.scrollWidth > el.clientWidth + 1 && !el.getAttribute('title') && !(root as HTMLElement).getAttribute('title')) problems.push(`${id} clipped (scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth}) with no title`);
        if (parseFloat(cs.fontSize) < 12) problems.push(`${id} font ${cs.fontSize} < 12px`);
        const fg = parse(cs.color), bg = bgOf(el);
        const l1 = lum(fg), l2 = lum(bg);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        if (ratio < 4.5) problems.push(`${id} contrast ${ratio.toFixed(2)} < 4.5`);
      }
    }
    return { problems, checked };
  });
  expect(res.checked, 'no goal/quest text found to check').toBeGreaterThan(0);
  expect(res.problems, res.problems.join('\n')).toEqual([]);
});

test('long bounty and goal text stays one line, ellipsised, titled, on screen', async ({ page }) => {
  await page.evaluate(`(() => { const c = ${NG}; const b = c.bounty.all[0]; b.description = '${LONG}'; b.progress = b.target; b.claimed = false; c.refresh(); })()`);
  await nextFrames(page, 8);
  const r = await page.evaluate(() => {
    const h = document.querySelector('.header-container') as HTMLElement;
    const t = document.querySelector('app-next-goal .goal-text') as HTMLElement | null;
    const btn = document.querySelector('app-next-goal button') as HTMLElement | null;
    const tr = t?.getBoundingClientRect();
    return {
      headerH: h.getBoundingClientRect().height, headerSW: h.scrollWidth, headerCW: h.clientWidth,
      textH: tr?.height ?? 0, lineH: t ? parseFloat(getComputedStyle(t).lineHeight) || parseFloat(getComputedStyle(t).fontSize) * 1.3 : 0,
      right: tr?.right ?? 0, left: tr?.left ?? 0, iw: window.innerWidth,
      overflowing: t ? t.scrollWidth > t.clientWidth + 1 : false,
      ellipsis: t ? getComputedStyle(t).textOverflow : '', nowrap: t ? getComputedStyle(t).whiteSpace : '',
      title: btn?.getAttribute('title') ?? '', docSW: document.documentElement.scrollWidth,
    };
  });
  expect(r.textH, 'goal text element missing').toBeGreaterThan(0);
  expect(r.headerH, 'header grew beyond one row').toBeLessThanOrEqual(70);
  expect(r.textH, 'goal text wrapped').toBeLessThanOrEqual(r.lineH + 4);
  expect(r.ellipsis).toBe('ellipsis');
  expect(r.nowrap).toBe('nowrap');
  expect(r.overflowing, 'long text should be clipped with ellipsis').toBe(true);
  expect(r.title.length, 'full text in title').toBeGreaterThan(100);
  expect(r.left).toBeGreaterThanOrEqual(0);
  expect(r.right).toBeLessThanOrEqual(r.iw);
  expect(r.docSW).toBeLessThanOrEqual(r.iw + 1);
  // the same long text inside the Journal bounty card must stay inside the viewport
  await skipTutorials(page); // a late tutorial overlay would intercept the click
  await page.locator('app-header button[aria-label*="Journal"]').first().click();
  await page.locator('.bounty .b-title').first().waitFor();
  await nextFrames(page, 4);
  const j = await page.evaluate(() => {
    const t = document.querySelector('.bounty .b-title') as HTMLElement | null;
    const bar = document.querySelector('.bounty .bar') as HTMLElement | null;
    const tr = t?.getBoundingClientRect(), br = bar?.getBoundingClientRect();
    return { ok: !!t && !!bar, tr: tr && [tr.left, tr.top, tr.right, tr.bottom], barH: br?.height ?? 0, barVisible: !!br && br.bottom <= window.innerHeight && br.right <= window.innerWidth,
      iw: window.innerWidth, ih: window.innerHeight, sh: document.documentElement.scrollHeight, fs: t ? parseFloat(getComputedStyle(t).fontSize) : 0 };
  });
  expect(j.ok, 'bounty card missing').toBe(true);
  expect(j.tr![0]).toBeGreaterThanOrEqual(0);
  expect(j.tr![2]).toBeLessThanOrEqual(j.iw);
  expect(j.barH).toBeGreaterThan(8);
  expect(j.barVisible, 'progress bar visible').toBe(true);
  expect(j.sh).toBeLessThanOrEqual(j.ih + 1);
  expect(j.fs).toBeGreaterThanOrEqual(12);
});

for (const unlocked of [false, true]) test(`combat log has a fixed height and scrolls internally${unlocked ? ' (all features unlocked)' : ''}`, async ({ page }) => {
  test.setTimeout(150_000);
  if (unlocked) await unlockAllFeatures(page);
  await setSpeed(page, 5);
  const sample = () => page.evaluate((regions) => {
    const log = document.querySelector('.combat-log') as HTMLElement | null;
    const rect = (sel: string) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); };
    return {
      logH: log ? Math.round(log.getBoundingClientRect().height) : -1,
      overflowY: log ? getComputedStyle(log).overflowY : 'none',
      lines: log ? log.children.length : 0,
      others: ['stats', 'inventory', 'combatArea', 'playerPortrait', 'monsterPortrait', 'encounter'].map(k => [k, rect((regions as any)[k])]),
      pageScroll: document.documentElement.scrollHeight - window.innerHeight,
    };
  }, REGIONS);
  const first = await sample();
  expect(first.logH, 'combat log element missing').toBeGreaterThan(0);
  expect(['auto', 'scroll', 'hidden'], `log overflow-y is ${first.overflowY}`).toContain(first.overflowY);
  const end = Date.now() + 10_000;
  let maxLines = first.lines;
  while (Date.now() < end) {
    const s = await sample();
    maxLines = Math.max(maxLines, s.lines);
    expect(s.logH, 'combat log height changed as lines were added').toBe(first.logH);
    expect(JSON.stringify(s.others), 'a region moved while the log grew').toBe(JSON.stringify(first.others));
    expect(s.pageScroll, 'page gained scroll as log grew').toBeLessThanOrEqual(1);
    await nextFrames(page, 12);
  }
  expect(maxLines).toBeGreaterThan(first.lines - 1);
});

test('placement stays close to master', async ({ page }) => {
  await setSpeed(page, 1);
  await waitForPhase(page, 'fighting');
  await nextFrames(page, 8);
  const key = test.info().project.name;
  const vp = page.viewportSize()!;
  const master = baseline[key].rects as Record<string, Rect | null>;
  const now = await regionRects(page);
  const problems: string[] = [];
  const tolX = vp.width * PLACEMENT_FRAC, tolY = vp.height * PLACEMENT_FRAC;
  for (const k of Object.keys(master)) {
    const m = master[k], n = now[k];
    if (!m) continue;
    if (!n) { if (k !== 'prize') problems.push(`${k} missing (master ${JSON.stringify(m)})`); continue; }
    const d = { x: Math.abs(n.x - m.x), y: Math.abs(n.y - m.y), w: Math.abs(n.w - m.w), h: Math.abs(n.h - m.h) };
    if (d.x > tolX || d.w > tolX || d.y > tolY || d.h > tolY) problems.push(`${k}: now ${JSON.stringify(n)} vs master ${JSON.stringify(m)} (tol ${Math.round(tolX)}x${Math.round(tolY)})`);
  }
  expect(problems, problems.join('\n')).toEqual([]);
});

test('images all load on the combat screen (no broken icons)', async ({ page }) => {
  await setSpeed(page, 5);
  await waitForPhase(page, ['won', 'recovering', 'awaitingLoot']);
  await page.waitForLoadState('networkidle');
  const broken = await page.evaluate(() => Array.from(document.querySelectorAll('img'))
    .filter(i => { const r = i.getBoundingClientRect(); return r.width > 0 && r.height > 0 && i.offsetParent !== null; })
    .filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute('src')));
  expect(broken, `broken images: ${broken.join(', ')}`).toEqual([]);
});
