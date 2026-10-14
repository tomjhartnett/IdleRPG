import { GameEvent } from '../services/game-events.service';
import { BOSS_INTERVAL, ZONES } from './bounty.model';

export interface AchievementReward { skillPoints: number; gold: number; credits: number; }

export interface Achievement {
  id: string;
  name: string;
  description: string;
  title: string;
  /** Stat key that must reach `target`. */
  stat: string;
  target: number;
  reward: AchievementReward;
}

/** Lifetime stats the achievements read. Counters add; "max" stats keep the best value. */
export type AchievementStats = Record<string, number>;

const R = (skillPoints: number, gold = 0, credits = 0): AchievementReward => ({ skillPoints, gold, credits });

const bossAchievements: Achievement[] = ZONES.map((z, i) => ({
  id: `boss_${i + 1}`,
  name: `${z.boss.replace(/^The /, '')} Slain`,
  description: `Clear ${z.boss} for the first time`,
  title: `Bane of ${z.boss.replace(/^The /, '').split(' ')[0]}`,
  stat: `boss_${i + 1}`,
  target: 1,
  reward: R(1, 500 * (i + 1), 5 * (i + 1)),
}));

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'kill_1', name: 'First Blood', description: 'Slay your first monster', title: 'Novice', stat: 'kills', target: 1, reward: R(0, 50) },
  { id: 'kill_100', name: 'Hundred Slain', description: 'Slay 100 monsters', title: 'Slayer', stat: 'kills', target: 100, reward: R(1, 300) },
  { id: 'kill_1k', name: 'Thousand Slain', description: 'Slay 1,000 monsters', title: 'Reaper', stat: 'kills', target: 1000, reward: R(1, 2000, 5) },
  { id: 'kill_10k', name: 'Ten Thousand Slain', description: 'Slay 10,000 monsters', title: 'Scourge', stat: 'kills', target: 10000, reward: R(2, 20000, 25) },
  { id: 'death_1', name: 'Humbled', description: 'Die for the first time', title: 'the Humbled', stat: 'deaths', target: 1, reward: R(0, 100) },
  { id: 'death_25', name: 'Stubborn', description: 'Die 25 times and keep going', title: 'the Stubborn', stat: 'deaths', target: 25, reward: R(1, 1000) },
  { id: 'level_10', name: 'Getting Started', description: 'Reach level 10', title: 'Adventurer', stat: 'maxLevel', target: 10, reward: R(0, 200) },
  { id: 'level_50', name: 'Seasoned', description: 'Reach level 50', title: 'Veteran', stat: 'maxLevel', target: 50, reward: R(1, 3000, 5) },
  { id: 'level_100', name: 'Centurion', description: 'Reach level 100', title: 'Centurion', stat: 'maxLevel', target: 100, reward: R(2, 15000, 15) },
  ...bossAchievements,
  { id: 'boss_clears_10', name: 'Boss Hunter', description: 'Clear 10 bosses', title: 'Boss Hunter', stat: 'bossClears', target: 10, reward: R(1, 2000, 10) },
  { id: 'reforge_1', name: 'Reforged', description: 'Reach reforge rank 1', title: 'Smith', stat: 'maxReforge', target: 1, reward: R(1, 1000) },
  { id: 'reforge_5', name: 'Master Reforger', description: 'Reach reforge rank 5', title: 'Forgemaster', stat: 'maxReforge', target: 5, reward: R(2, 10000, 10) },
  { id: 'reforge_10', name: 'Legendary Forge', description: 'Reach reforge rank 10', title: 'the Unbroken', stat: 'maxReforge', target: 10, reward: R(3, 50000, 30) },
  { id: 'set_piece_1', name: 'Matching Pair', description: 'Find your first set piece', title: 'Collector', stat: 'setPieces', target: 1, reward: R(0, 500, 2) },
  { id: 'set_piece_25', name: 'Set Collector', description: 'Find 25 set pieces', title: 'Curator', stat: 'setPieces', target: 25, reward: R(2, 10000, 15) },
  { id: 'relic_1', name: 'Ascendant', description: 'Ascend a relic', title: 'Relic Bearer', stat: 'relicsAscended', target: 1, reward: R(1, 2000, 5) },
  { id: 'nemesis_1', name: 'Nemesis Survivor', description: 'Defeat a Nemesis encounter', title: 'Nemesis-Slayer', stat: 'nemesisWins', target: 1, reward: R(1, 3000, 10) },
  { id: 'elite_50', name: 'Elite Hunter', description: 'Win 50 Elite or harder encounters', title: 'Elite Hunter', stat: 'eliteWins', target: 50, reward: R(1, 5000, 10) },
  { id: 'research_10', name: 'Scholar', description: 'Raise a research upgrade to level 10', title: 'Scholar', stat: 'maxResearch', target: 10, reward: R(1, 2000, 10) },
  { id: 'reinforce_5', name: 'Reinforced', description: 'Reinforce an item to +5', title: 'Reinforcer', stat: 'maxReinforce', target: 5, reward: R(1, 1000) },
  { id: 'rebirth_1', name: 'Reborn', description: 'Rebirth for the first time', title: 'the Reborn', stat: 'rebirths', target: 1, reward: R(1, 1000, 5) },
  { id: 'rebirth_10', name: 'Eternal Cycle', description: 'Rebirth 10 times', title: 'the Eternal', stat: 'rebirths', target: 10, reward: R(2, 20000, 20) },
];

/** Pure stats update for an event. Mutates and returns stats. */
export function applyEventToStats(s: AchievementStats, e: GameEvent): AchievementStats {
  const add = (k: string, n = 1) => { s[k] = (s[k] ?? 0) + n; };
  const max = (k: string, v: number) => { s[k] = Math.max(s[k] ?? 0, v); };
  switch (e.type) {
    case 'kill':
      add('kills');
      if (e.tier === 'Elite' || e.tier === 'Nemesis') add('eliteWins');
      if (e.tier === 'Nemesis') add('nemesisWins');
      break;
    case 'death': add('deaths'); break;
    case 'levelUp': max('maxLevel', e.level); break;
    case 'bossClear':
      add('bossClears');
      if (e.firstClear) {
        const idx = Math.floor(e.level / BOSS_INTERVAL);
        if (idx >= 1 && idx <= ZONES.length) max(`boss_${idx}`, 1);
      }
      break;
    case 'rebirth': add('rebirths'); max('maxReforge', e.reforgeRank); break;
    case 'reinforce': max('maxReinforce', e.newLevel); break;
    case 'setPieceGained': add('setPieces'); break;
    case 'researchPurchased': max('maxResearch', e.level); break;
    case 'relicAscended': add('relicsAscended'); break;
  }
  return s;
}
