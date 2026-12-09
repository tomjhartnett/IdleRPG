import { computePlacement, computeBesideGroup, clampBoxToViewport, BESIDE_FIRST, Box, Size } from './tutorial-placement';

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

  describe('beside-first order (fu-114)', () => {
    const vp: Size = { width: 1920, height: 1080 };

    it('puts the card to the right of the target when there is room', () => {
      const t: Box = { top: 300, left: 200, width: 400, height: 300 };
      const p = computePlacement(t, BESIDE_FIRST, tip, vp);
      expect(p.side).toBe('right');
      expect(p.left).toBe(200 + 400 + 20);
      expect(p.top).toBe(300 + 150 - 110);
    });

    it('uses the left when the right is full', () => {
      const t: Box = { top: 300, left: 1300, width: 500, height: 300 };
      const p = computePlacement(t, BESIDE_FIRST, tip, vp);
      expect(p.side).toBe('left');
      expect(p.left + tip.width).toBeLessThanOrEqual(1300 - 20);
    });

    it('goes below, then above, when neither side has room', () => {
      const wide: Box = { top: 100, left: 20, width: 1880, height: 200 };
      expect(computePlacement(wide, BESIDE_FIRST, tip, vp).side).toBe('bottom');
      const low: Box = { top: 800, left: 20, width: 1880, height: 200 };
      expect(computePlacement(low, BESIDE_FIRST, tip, vp).side).toBe('top');
    });

    it('never overlaps the target when a side is chosen', () => {
      const t: Box = { top: 300, left: 200, width: 400, height: 300 };
      const p = computePlacement(t, BESIDE_FIRST, tip, vp);
      const overlap = p.left < t.left + t.width && p.left + tip.width > t.left && p.top < t.top + t.height && p.top + tip.height > t.top;
      expect(overlap).toBeFalse();
    });
  });

  it('centres with no target', () => {
    expect(computePlacement(null, 'bottom', tip, sizes[0]).side).toBeNull();
  });

  describe('beside a card group (fu-157)', () => {
    const card: Size = { width: 460, height: 190 };
    const vp1366: Size = { width: 1366, height: 768 };
    // Relic list: three rows of three cards, first card on the group's left edge.
    const group: Box = { top: 260, left: 560, width: 760, height: 420 };
    const first: Box = { top: 260, left: 560, width: 240, height: 130 };

    it('goes left of the group, 20px away, centred on the first card, covering no card', () => {
      const p = computeBesideGroup(group, first, card, vp1366)!;
      expect(p.side).toBe('left');
      expect(p.left + card.width).toBe(group.left - 20);
      expect(p.top).toBe(first.top + first.height / 2 - card.height / 2);
    });

    it('uses the right side when the left has no room and the first card is at the right edge', () => {
      const col: Box = { top: 100, left: 100, width: 240, height: 500 };
      const p = computeBesideGroup(col, { ...col, height: 130 }, card, vp1366);
      expect(p).not.toBeNull();
      expect(p!.side).toBe('right');
      expect(p!.left).toBe(col.left + col.width + 20);
    });

    it('returns null when neither side has room, so the caller keeps the below-the-row placement', () => {
      const wide: Box = { top: 260, left: 200, width: 960, height: 420 };
      expect(computeBesideGroup(wide, { ...first, left: 200 }, card, vp1366)).toBeNull();
    });

    it('keeps the card inside the viewport vertically when the first card is near the bottom', () => {
      const p = computeBesideGroup(group, { ...first, top: 700, height: 60 }, card, vp1366)!;
      expect(p.top + card.height).toBeLessThanOrEqual(vp1366.height - 8);
    });
  });

  it('clamps a target box to the viewport', () => {
    const b = clampBoxToViewport({ top: 700, left: -50, width: 200, height: 300 }, sizes[0]);
    expect(b).toEqual({ top: 700, left: 0, width: 150, height: 68 });
  });
});
