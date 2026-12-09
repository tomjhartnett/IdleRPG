/** Pure layout maths for the tutorial tooltip: keeps the whole card, buttons included, inside the viewport. */
export type Side = 'top' | 'bottom' | 'left' | 'right';

export interface Box { top: number; left: number; width: number; height: number; }
export interface Size { width: number; height: number; }

export interface Placement {
  top: number;
  left: number;
  /** Side of the target the card sits on; null when the card is docked because no side fits. */
  side: Side | null;
}

export const TOOLTIP_GAP = 20;
export const VIEWPORT_MARGIN = 8;

/**
 * The card goes beside the target, not over the content it explains: computePlacement is asked for
 * this side first, then tries left, bottom and top in that order (the other sides follow the preferred one).
 */
export const BESIDE_FIRST: Side = 'right';

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(v, max));
}

/** Target box limited to the viewport (what the spotlight can actually show). */
export function clampBoxToViewport(box: Box, vp: Size): Box {
  const top = clamp(box.top, 0, vp.height);
  const left = clamp(box.left, 0, vp.width);
  const bottom = clamp(box.top + box.height, 0, vp.height);
  const right = clamp(box.left + box.width, 0, vp.width);
  return { top, left, width: right - left, height: bottom - top };
}

function candidate(target: Box, side: Side, tip: Size): { top: number; left: number } {
  const cx = target.left + target.width / 2;
  const cy = target.top + target.height / 2;
  switch (side) {
    case 'top': return { top: target.top - TOOLTIP_GAP - tip.height, left: cx - tip.width / 2 };
    case 'bottom': return { top: target.top + target.height + TOOLTIP_GAP, left: cx - tip.width / 2 };
    case 'left': return { top: cy - tip.height / 2, left: target.left - TOOLTIP_GAP - tip.width };
    case 'right': return { top: cy - tip.height / 2, left: target.left + target.width + TOOLTIP_GAP };
  }
}

function fits(p: { top: number; left: number }, tip: Size, vp: Size): boolean {
  const m = VIEWPORT_MARGIN;
  return p.top >= m && p.left >= m && p.top + tip.height <= vp.height - m && p.left + tip.width <= vp.width - m;
}

/** Fully-visible target area, or null when the target is mostly off-screen. */
function isVisible(target: Box, vp: Size): boolean {
  const v = clampBoxToViewport(target, vp);
  return v.width > 0 && v.height > 0;
}

/**
 * fu-157: a card that points at the first of several grouped cards (relics) goes beside the whole group when
 * there is room, so it covers none of them: left of the group when the first card is on its left edge, right of it
 * when the first card is on its right edge (single column). Vertically centred on the first card, kept inside the
 * viewport. Null when neither side has room: the caller keeps its below-the-row placement.
 */
export function computeBesideGroup(group: Box, first: Box, tip: Size, vp: Size): Placement | null {
  const m = VIEWPORT_MARGIN;
  const maxTop = Math.max(m, vp.height - tip.height - m);
  const top = clamp(first.top + first.height / 2 - tip.height / 2, m, maxTop);
  const edgeTolerance = 4;
  const left = group.left - TOOLTIP_GAP - tip.width;
  if (Math.abs(first.left - group.left) <= edgeTolerance && left >= m) return { top, left, side: 'left' };
  const groupRight = group.left + group.width;
  const right = groupRight + TOOLTIP_GAP;
  if (Math.abs(first.left + first.width - groupRight) <= edgeTolerance && right + tip.width <= vp.width - m) {
    return { top, left: right, side: 'right' };
  }
  return null;
}

export function computePlacement(target: Box | null, preferred: Side, tip: Size, vp: Size): Placement {
  const m = VIEWPORT_MARGIN;
  const maxTop = Math.max(m, vp.height - tip.height - m);
  const maxLeft = Math.max(m, vp.width - tip.width - m);
  const centred = { top: clamp((vp.height - tip.height) / 2, m, maxTop), left: clamp((vp.width - tip.width) / 2, m, maxLeft) };
  if (!target) return { ...centred, side: null };

  if (isVisible(target, vp)) {
    const vis = clampBoxToViewport(target, vp);
    const order: Side[] = [preferred, OPPOSITE[preferred],
      ...(['bottom', 'top', 'right', 'left'] as Side[]).filter(s => s !== preferred && s !== OPPOSITE[preferred])];
    for (const side of order) {
      const c = candidate(vis, side, tip);
      // Slide along the target's edge into the viewport, but only the cross axis.
      const slid = side === 'top' || side === 'bottom'
        ? { top: c.top, left: clamp(c.left, m, maxLeft) }
        : { top: clamp(c.top, m, maxTop), left: c.left };
      if (fits(slid, tip, vp)) return { ...slid, side };
    }
  }
  // No side fits (huge or off-screen target): dock at the bottom centre so Next and Skip stay reachable.
  return { top: maxTop, left: centred.left, side: null };
}
