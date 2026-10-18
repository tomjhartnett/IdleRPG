import { GameEventsService } from './game-events.service';
import { RecordsService } from './records.service';
import { RunHistoryService } from './run-history.service';

describe('RecordsService', () => {
  let events: GameEventsService;
  let history: RunHistoryService;
  let rec: RecordsService;

  beforeEach(() => {
    events = new GameEventsService();
    history = new RunHistoryService();
    rec = new RecordsService(events, history);
  });

  const kill = (lvl = 1) => events.emit({ type: 'kill', monsterLevel: lvl, rarity: 'Common', tier: null, affixes: [], zoneId: 'z', isBoss: false });

  it('tracks kills, win streak and highest level', () => {
    kill(3); kill(5); kill(4);
    events.emit({ type: 'death' });
    kill(2);
    events.emit({ type: 'levelUp', level: 9 });
    expect(rec.totalKills).toBe(4);
    expect(rec.longestWinStreak).toBe(3);
    expect(rec.winStreak).toBe(1);
    expect(rec.highestLevel).toBe(9);
  });

  it('keeps the fastest boss time and compares the run against it', () => {
    history.startRun(1, 10, 'Common');
    history.advanceTime(100);
    events.emit({ type: 'bossClear', level: 25, firstClear: true });
    expect(rec.vsBest(25)).toEqual({ level: 25, recordSeconds: 100, currentSeconds: 100, delta: 0 });
    events.emit({ type: 'rebirth', reforgeRank: 2 });
    expect(rec.highestReforgeRank).toBe(2);
    expect(rec.vsBest(25).delta).toBeNull();
    history.startRun(1, 20, 'Mythic');
    history.advanceTime(70);
    events.emit({ type: 'bossClear', level: 25, firstClear: false });
    expect(rec.vsBest(25).recordSeconds).toBe(70);
    events.emit({ type: 'rebirth', reforgeRank: 3 });
    history.startRun(1, 20, 'Mythic');
    history.advanceTime(90);
    events.emit({ type: 'bossClear', level: 25, firstClear: false });
    expect(rec.vsBest(25)).toEqual({ level: 25, recordSeconds: 70, currentSeconds: 90, delta: -20 });
  });

  it('round-trips through serialize and restore, and resets', () => {
    history.advanceTime(50);
    kill(7);
    events.emit({ type: 'bossClear', level: 25, firstClear: true });
    const saved = JSON.parse(JSON.stringify(rec.serialize()));
    const other = new RecordsService(events, new RunHistoryService());
    other.restore(saved);
    expect(other.serialize()).toEqual(saved);
    expect(other.playSeconds).toBe(50);
    other.restore(undefined);
    expect(other.totalKills).toBe(0);
    expect(other.bestBossSeconds).toEqual({});
  });

  it('stores highest level as a whole number', () => {
    kill(447.7);
    expect(rec.highestLevel).toBe(447);
    rec.restore({ highestLevel: 12.9 });
    expect(rec.highestLevel).toBe(12);
  });
});
