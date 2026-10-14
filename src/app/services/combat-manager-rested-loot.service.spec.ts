import { TestBed } from '@angular/core/testing';
import { CombatManagerService } from './combat-manager.service';
import { PlayerManagementService } from './player-management.service';
import { ItemFilterService } from './item-filter.service';
import { ItemGeneratorService } from './item-generator.service';
import { GameEvent, GameEventsService } from './game-events.service';
import { LootFeedService } from './loot-feed.service';
import { TutorialService } from './tutorial.service';
import { createTutorialServiceMock } from '../testing/tutorial-service.mock';
import { xpToNextLevelFor } from '../engine/rewards';

describe('CombatManagerService - rested XP and loot events', () => {
  let service: CombatManagerService;
  let players: PlayerManagementService;
  let filter: ItemFilterService;
  let events: GameEvent[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: TutorialService, useValue: createTutorialServiceMock() }]
    });
    service = TestBed.inject(CombatManagerService);
    players = TestBed.inject(PlayerManagementService);
    filter = TestBed.inject(ItemFilterService);
    // Keep gear fixed between kills: an auto-equipped weapon changes the XP multiplier.
    filter._isFiltering = false;
    filter._isAutoEquiping = false;
    events = [];
    TestBed.inject(GameEventsService).events$.subscribe(e => events.push(e));
    service.stopLoop();
  });

  afterEach(() => service.destroy());

  function win(level = 5) {
    service.generateMonster(level, 'Common');
    Object.defineProperty(service._currentMonster, "xpAwarded", { value: 100, configurable: true });
    service._currentMonster.currentHp = 0;
    players.player.currentHp = players.player.maxHp;
    service.endCombat();
  }
  const xpOf = () => players.player.xp;
  const loots = () => events.filter(e => e.type === 'loot') as Extract<GameEvent, { type: 'loot' }>[];

  it('caps the rested pool at 1.5 levels of XP', () => {
    players.player.level = 10;
    const cap = 1.5 * xpToNextLevelFor(10);
    expect(service.restedCap).toBe(cap);
    expect(service.addRested(cap * 3)).toBe(cap);
    expect(service.restedXp).toBe(cap);
    expect(service.addRested(10)).toBe(0);
  });

  it('doubles kill XP while rested and drains the pool', () => {
    players.player.level = 20;
    players.player.xp = 0;
    win(20);
    const base = xpOf();
    expect(base).toBeGreaterThan(0);
    players.player.xp = 0;
    service.setRested(base * 1.5);
    win(20);
    expect(xpOf()).toBe(base * 2);
    expect(service.restedXp).toBe(base * 0.5);
    players.player.xp = 0;
    win(20);
    expect(xpOf()).toBe(base + base * 0.5);
    expect(service.restedXp).toBe(0);
  });

  it('never lets the bonus pass the boss gate', () => {
    players.player.level = 50; // gated: boss not cleared
    players.player.xp = xpToNextLevelFor(50) - 2;
    service.setRested(service.restedCap);
    win(50);
    expect(players.player.level).toBe(50);
    expect(xpOf()).toBeLessThanOrEqual(xpToNextLevelFor(50) - 1);
  });

  it('emits exactly one loot event per drop (pending when not filtering)', () => {
    filter._isFiltering = false;
    win();
    const l = loots();
    expect(l.length).toBe(1);
    expect(l[0].outcome).toBe('pending');
    expect(l[0].item.iconPath).toBeTruthy();
  });

  it('resolves a held drop once filtering and auto-equip are back on, so the loop resumes', () => {
    filter._isFiltering = false;
    win();
    expect(service.phase).toBe('awaitingLoot');
    service.autoResolvePendingLoot();
    expect(service.phase).toBe('awaitingLoot'); // still off: the player decides

    filter._isFiltering = true;
    filter._isAutoEquiping = true;
    service.autoResolvePendingLoot();
    expect(service.phase).toBe('won');
    const l = loots();
    expect(l.length).toBe(2);
    expect(['equipped', 'discarded', 'absorbed', 'vaulted']).toContain(l[1].outcome);
  });

  it('never auto-replaces an equipped set piece with an ordinary drop', () => {
    const gen = TestBed.inject(ItemGeneratorService);
    const setPiece = gen.generateSetItem(3, 'berserker_rage', "Berserker's Rage", 'Head', 'Mythic');
    players.player.inventorySet.addItem(setPiece);
    const better = gen.generateItem(60, 'Mythic', 'Head');
    spyOn(gen, 'generateItem').and.returnValue(better);
    filter._isFiltering = true;
    filter._isAutoEquiping = true;
    filter._autoUpgradeSetItems = false; // no vault absorb: test the plain auto-equip path
    win();
    expect(players.player.inventorySet.slots.get('Head')?.setId).toBe('berserker_rage'); // set pieces rescale to the player level
    expect(loots().pop()!.outcome).toBe('discarded');
  });

  it('reports equipped or discarded when auto-equipping', () => {
    filter._isFiltering = true;
    filter._isAutoEquiping = true;
    for (let i = 0; i < 5; i++) win();
    const l = loots();
    expect(l.length).toBe(5);
    for (const e of l) expect(['equipped', 'discarded', 'absorbed']).toContain(e.outcome);
    expect(l[0].outcome).toBe('equipped'); // empty slot or better
  });

  it('feeds the loot feed: keeps 20, flags jackpots', () => {
    const feed = TestBed.inject(LootFeedService);
    const bus = TestBed.inject(GameEventsService);
    const jackpots: string[] = [];
    feed.jackpot$.subscribe(e => jackpots.push(e.item.name));
    const mk = (name: string, rarity: string, setId?: string): GameEvent => ({
      type: 'loot', outcome: 'discarded', item: { name, rarity, level: 1, slot: 'Head', setId, iconPath: 'x' }
    });
    bus.emit(mk('c', 'Rare'));
    bus.emit(mk('e', 'Epic'));
    bus.emit(mk('s', 'Rare', 'set1'));
    expect(jackpots).toEqual(['e', 's']);
    for (let i = 0; i < 30; i++) bus.emit(mk('n' + i, 'Common'));
    expect(feed.snapshot.length).toBe(20);
    expect(feed.snapshot[0].item.name).toBe('n29');
    expect(ItemGeneratorService).toBeDefined();
  });
});
