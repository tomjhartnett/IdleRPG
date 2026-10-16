import { computePlacement, clampBoxToViewport, Box, Size } from './tutorial-placement';

describe('tutorial placement', () => {
  const tip: Size = { width: 400, height: 220 };
  const sizes: Size[] = [
    { width: 1366, height: 768 }, { width: 1280, height: 720 }, { width: 1920, height: 1080 }, { width: 400, height: 800 }
  ];
  const targets: Box[] = [
    { top: 807, left: 300, width: 500, height: 100 },     // below the fold (set-bonuses, JRN-1)
    { top: -200, left: 10, width: 300, height: 100 },     // above the viewport
    { top: 0, left: 0, width: 1366, height: 3000 },       // huge
    { top: 300, left: 1300, width: 200, height: 50 },     // right edge, partly off-screen
    { top: 10, left: 10, width: 60, height: 40 },         // top-left corner
    { top: 700, left: 600, width: 100, height: 60 }
  ];

  it('keeps the whole card inside every viewport for every target and preferred side', () => {
    for (const vp of sizes) {
      for (const t of targets) {
        for (const side of ['top', 'bottom', 'left', 'right'] as const) {
          const p = computePlacement(t, side, { width: Math.min(tip.width, vp.width - 16), height: tip.height }, vp);
          const w = Math.min(tip.width, vp.width - 16);
          expect(p.top).toBeGreaterThanOrEqual(0);
          expect(p.left).toBeGreaterThanOrEqual(0);
          expect(p.top + tip.height).toBeLessThanOrEqual(vp.height);
          expect(p.left + w).toBeLessThanOrEqual(vp.width);
        }
      }
    }
  });

  it('docks the card on screen when the target is off-screen (JRN-1)', () => {
    const p = computePlacement({ top: 807, left: 300, width: 500, height: 100 }, 'top', tip, sizes[0]);
    expect(p.top + tip.height).toBeLessThanOrEqual(768);
  });

  it('uses the preferred side when it fits', () => {
    const p = computePlacement({ top: 300, left: 500, width: 200, height: 50 }, 'bottom', tip, sizes[0]);
    expect(p.side).toBe('bottom');
    expect(p.top).toBe(370);
  });

  it('flips to the opposite side when the preferred one does not fit', () => {
    const p = computePlacement({ top: 100, left: 500, width: 200, height: 50 }, 'top', tip, sizes[0]);
    expect(p.side).toBe('bottom');
  });

  it('centres with no target', () => {
    expect(computePlacement(null, 'bottom', tip, sizes[0]).side).toBeNull();
  });

  it('clamps a target box to the viewport', () => {
    const b = clampBoxToViewport({ top: 700, left: -50, width: 200, height: 300 }, sizes[0]);
    expect(b).toEqual({ top: 700, left: 0, width: 150, height: 68 });
  });
});
