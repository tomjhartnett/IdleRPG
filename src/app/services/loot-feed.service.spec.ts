import { GameEventsService, LootItemInfo } from './game-events.service';
import { LootFeedEntry, LootFeedService } from './loot-feed.service';

function item(name: string, rarity = 'Common', extra: Partial<LootItemInfo> = {}): LootItemInfo {
  return { name, rarity, level: 1, slot: 'Weapon', iconPath: 'x.png', ...extra };
}

describe('LootFeedService', () => {
  let events: GameEventsService;
  let feed: LootFeedService;

  beforeEach(() => {
    events = new GameEventsService();
    feed = new LootFeedService(events);
  });
  afterEach(() => feed.ngOnDestroy());

  it('records loot events newest first and ignores other events', () => {
    events.emit({ type: 'loot', item: item('A'), outcome: 'equipped' });
    events.emit({ type: 'death' });
    events.emit({ type: 'loot', item: item('B'), outcome: 'discarded' });
    expect(feed.snapshot.map(e => e.item.name)).toEqual(['B', 'A']);
  });

  it('caps the buffer at MAX_ENTRIES, dropping the oldest', () => {
    const n = LootFeedService.MAX_ENTRIES + 5;
    for (let i = 0; i < n; i++) events.emit({ type: 'loot', item: item('i' + i), outcome: 'equipped' });
    expect(feed.snapshot.length).toBe(LootFeedService.MAX_ENTRIES);
    expect(feed.snapshot[0].item.name).toBe('i' + (n - 1));
    expect(feed.snapshot[feed.snapshot.length - 1].item.name).toBe('i5');
  });

  it('flags Epic+ rarities and set pieces as jackpots', () => {
    expect(LootFeedService.isJackpot(item('a', 'Common'))).toBeFalse();
    expect(LootFeedService.isJackpot(item('a', 'Rare'))).toBeFalse();
    expect(LootFeedService.isJackpot(item('a', 'Epic'))).toBeTrue();
    expect(LootFeedService.isJackpot(item('a', 'Legendary'))).toBeTrue();
    expect(LootFeedService.isJackpot(item('a', 'Mythic'))).toBeTrue();
    expect(LootFeedService.isJackpot(item('a', 'Common', { setId: 's1' }))).toBeTrue();
  });

  it('fires jackpot$ only for jackpot drops', () => {
    const jackpots: LootFeedEntry[] = [];
    feed.jackpot$.subscribe(e => jackpots.push(e));
    events.emit({ type: 'loot', item: item('plain'), outcome: 'equipped' });
    events.emit({ type: 'loot', item: item('big', 'Epic'), outcome: 'equipped' });
    expect(jackpots.length).toBe(1);
    expect(jackpots[0].item.name).toBe('big');
    expect(jackpots[0].jackpot).toBeTrue();
  });

  it('settlePending updates only the newest matching pending row', () => {
    events.emit({ type: 'loot', item: item('X'), outcome: 'pending' });
    events.emit({ type: 'loot', item: item('X'), outcome: 'pending' });
    feed.settlePending('X', 1, 'equipped');
    expect(feed.snapshot.map(e => e.outcome)).toEqual(['equipped', 'pending']);
  });

  it('settlePending is a no-op when nothing matches', () => {
    events.emit({ type: 'loot', item: item('X'), outcome: 'equipped' });
    feed.settlePending('X', 1, 'discarded');
    feed.settlePending('Y', 1, 'discarded');
    expect(feed.snapshot[0].outcome).toBe('equipped');
  });

  it('clear empties the buffer and ngOnDestroy stops listening', () => {
    events.emit({ type: 'loot', item: item('A'), outcome: 'equipped' });
    feed.clear();
    expect(feed.snapshot.length).toBe(0);
    feed.ngOnDestroy();
    events.emit({ type: 'loot', item: item('B'), outcome: 'equipped' });
    expect(feed.snapshot.length).toBe(0);
  });
});
