import { compactNumber } from '../../pipes/compact-number.pipe';

/**
 * A combat event as the UI sees it. `source` names the side that was hit (the legacy
 * recentAttacks convention). Other lanes add `ability` / `status` events, so every field
 * beyond source is optional and unknown types degrade to their name or amount.
 */
export interface FxEvent {
  source?: string;
  damage?: number;
  amount?: number;
  wasCrit?: boolean;
  type?: string;
  name?: string;
  heal?: boolean;
  killed?: boolean;
  timestamp?: number;
}

export type FxKind = 'damage' | 'crit' | 'dodge' | 'heal' | 'other';
export interface FxText { kind: FxKind; text: string; }

export const LOG_CAP = 40;

function isHeal(e: FxEvent): boolean {
  return e.heal === true || e.type === 'heal';
}

/** Short text for a floating number, or null when the event has nothing to show. */
export function floatText(e: FxEvent | null | undefined): FxText | null {
  if (!e) return null;
  const value = typeof e.damage === 'number' ? e.damage : e.amount;
  const hasValue = typeof value === 'number' && isFinite(value);
  if (isHeal(e)) return hasValue ? { kind: 'heal', text: '+' + compactNumber(value) } : null;
  if (e.type && e.type !== 'attack') {
    const label = [e.name, hasValue ? compactNumber(value) : ''].filter(s => !!s).join(' ');
    return label ? { kind: 'other', text: label } : null;
  }
  if (!hasValue) return e.name ? { kind: 'other', text: e.name } : null;
  if (value === 0) return { kind: 'dodge', text: 'Dodge' };
  return e.wasCrit ? { kind: 'crit', text: compactNumber(value) + '!' } : { kind: 'damage', text: compactNumber(value) };
}

/** One readable combat log line, or null for an event with nothing to say. */
export function logLine(e: FxEvent | null | undefined, monsterName: string, killed = false): string | null {
  const t = floatText(e);
  if (!e || !t) return null;
  const value = typeof e.damage === 'number' ? e.damage : e.amount;
  const num = compactNumber(value as number);
  const monsterHit = e.source === 'monster'; // the monster was hit, so the player acted
  const crit = (e.wasCrit ? ' (crit)' : '') + (killed && monsterHit ? ' (kill)' : '');
  switch (t.kind) {
    case 'heal': return monsterHit ? `${monsterName} heals ${num}` : `You heal ${num}`;
    case 'dodge': return monsterHit ? `${monsterName} dodges your attack` : `You dodge ${monsterName}'s attack`;
    case 'other': return t.text;
    default: return monsterHit ? `You hit ${monsterName} for ${num}${crit}` : `${monsterName} hits you for ${num}${crit}`;
  }
}

/** Returns each event object only once (identity-based), so repeated change detection does not replay old hits. */
export class NewEventTracker {
  private seen = new WeakSet<object>();
  take(events: readonly FxEvent[] | null | undefined): FxEvent[] {
    const fresh: FxEvent[] = [];
    for (const e of events ?? []) {
      if (e && typeof e === 'object' && !this.seen.has(e)) { this.seen.add(e); fresh.push(e); }
    }
    return fresh;
  }
}
