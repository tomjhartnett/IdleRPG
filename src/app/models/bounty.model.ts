import { GameEvent } from '../services/game-events.service';

export interface Zone { id: string; name: string; minLevel: number; boss: string; }

export const ZONES: Zone[] = [
  { id: 'greenwood', name: 'Greenwood Vale', minLevel: 1, boss: 'Gnarlfang the Gnoll Chieftain' },
  { id: 'mirefen', name: 'Mirefen Marsh', minLevel: 25, boss: 'The Bog Mother' },
  { id: 'ashen', name: 'Ashen Barrens', minLevel: 50, boss: 'Drakkar the Dragonkin' },
  { id: 'frostpeak', name: 'Frostpeak', minLevel: 75, boss: 'Rimefang the Frost Wyrm' },
  { id: 'crypts', name: 'Hollow Crypts', minLevel: 100, boss: 'The Lich Lord' },
  { id: 'wastes', name: 'Burning Wastes', minLevel: 125, boss: 'Azgoroth the Pit Lord' },
];

export const BOSS_INTERVAL = 25;

export function zoneForLevel(level: number): Zone {
  let z = ZONES[0];
  for (const zone of ZONES) if (level >= zone.minLevel) z = zone;
  return z;
}

/** Next boss level strictly above `level` (bosses every 25 levels) and its name. */
export function nextBoss(level: number): { level: number; levelsAway: number; name: string } {
  const bossLevel = (Math.floor(level / BOSS_INTERVAL) + 1) * BOSS_INTERVAL;
  const idx = Math.min(ZONES.length - 1, bossLevel / BOSS_INTERVAL - 1);
  return { level: bossLevel, levelsAway: bossLevel - level, name: ZONES[idx].boss };
}

export type BountyKind = 'kills' | 'zoneKills' | 'strongWins' | 'affixKills' | 'bossClear' | 'reachLevel' | 'reinforce';

export interface BountyReward { gold: number; credits: number; setTokens: number; relicExp: number; }

export interface Bounty {
  id: string;
  kind: BountyKind;
  description: string;
  target: number;
  progress: number;
  /** zone id for zoneKills, affix id for affixKills */
  param?: string;
  reward: BountyReward;
  daily: boolean;
  /** Local date (YYYY-MM-DD) on which this slot was last rerolled; null if never. */
  rerolledOn: string | null;
  claimed: boolean;
}

export const BOUNTY_AFFIXES = ['armored', 'nimble', 'brutal', 'frenzied', 'vampiric', 'thorned', 'executioner', 'nullifying', 'resistant', 'regenerating'];
const KINDS: BountyKind[] = ['kills', 'zoneKills', 'strongWins', 'affixKills', 'bossClear', 'reachLevel', 'reinforce'];

export function isComplete(b: Bounty): boolean {
  return b.progress >= b.target;
}

export function localDateKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export interface GenerateOpts {
  level: number;
  zoneId?: string;
  daily?: boolean;
  rng?: () => number;
  /** kinds to avoid so the active bounties differ */
  avoid?: BountyKind[];
  id?: string;
  /** force a kind (tests) */
  kind?: BountyKind;
}

export function generateBounty(o: GenerateOpts): Bounty {
  const rng = o.rng ?? Math.random;
  const level = Math.max(1, Math.floor(o.level));
  const filtered = KINDS.filter(k => !(o.avoid ?? []).includes(k));
  const pool = filtered.length ? filtered : KINDS;
  const kind = o.kind ?? pool[Math.floor(rng() * pool.length)];
  const zone = o.zoneId ? (ZONES.find(z => z.id === o.zoneId) ?? zoneForLevel(level)) : zoneForLevel(level);
  let target = 1, param: string | undefined, description = '', weight = 1;
  switch (kind) {
    case 'kills': target = 20 + Math.floor(level / 2); description = `Slay ${target} monsters`; break;
    case 'zoneKills': target = 15 + Math.floor(level / 3); param = zone.id; description = `Slay ${target} monsters in ${zone.name}`; break;
    case 'strongWins': target = 5 + Math.floor(level / 10); description = `Win ${target} Strong or harder encounters`; weight = 1.8; break;
    case 'affixKills': target = 6 + Math.floor(level / 15); param = BOUNTY_AFFIXES[Math.floor(rng() * BOUNTY_AFFIXES.length)]; description = `Slay ${target} ${param} monsters`; weight = 1.6; break;
    case 'bossClear': target = 1; description = 'Clear a boss'; weight = 2.5; break;
    case 'reachLevel': target = level + 3; description = `Reach level ${target} this run`; weight = 1.5; break;
    case 'reinforce': target = 3 + Math.floor(level / 10); description = `Reinforce an item to +${target}`; weight = 1.3; break;
  }
  const mult = o.daily ? 3 : 1;
  const reward: BountyReward = {
    gold: Math.round(100 * (1 + level * 0.5) * weight * mult),
    credits: Math.round((1 + Math.floor(level / 10)) * weight * mult),
    setTokens: o.daily ? 1 : (rng() < 0.05 ? 1 : 0),
    relicExp: Math.round((20 + level * 2) * weight * mult),
  };
  return {
    id: o.id ?? `b${Date.now().toString(36)}${Math.floor(rng() * 1e6).toString(36)}`,
    kind, description: o.daily ? `Daily: ${description}` : description, target,
    progress: kind === 'reachLevel' ? level : 0,
    param, reward, daily: !!o.daily, rerolledOn: null, claimed: false,
  };
}

/** Pure progress update. Returns true if progress changed. */
export function applyEvent(b: Bounty, e: GameEvent): boolean {
  if (b.claimed || isComplete(b)) return false;
  const before = b.progress;
  switch (b.kind) {
    case 'kills': if (e.type === 'kill') b.progress++; break;
    case 'zoneKills': if (e.type === 'kill' && e.zoneId === b.param) b.progress++; break;
    case 'strongWins':
      if (e.type === 'kill' && (e.tier === 'Strong' || e.tier === 'Elite' || e.tier === 'Nemesis')) b.progress++;
      break;
    case 'affixKills': if (e.type === 'kill' && e.affixes?.includes(b.param!)) b.progress++; break;
    case 'bossClear': if (e.type === 'bossClear') b.progress++; break;
    case 'reachLevel': if (e.type === 'levelUp') b.progress = Math.max(b.progress, e.level); break;
    case 'reinforce': if (e.type === 'reinforce') b.progress = Math.max(b.progress, e.newLevel); break;
  }
  b.progress = Math.min(b.progress, b.target);
  return b.progress !== before;
}
