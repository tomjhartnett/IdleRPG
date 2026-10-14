import { GameEventsService } from './game-events.service';
import { WALL_ATTEMPTS, WallAdvisorService, rankAdviceOptions, AdviceInputs } from './wall-advisor.service';

describe('rankAdviceOptions', () => {
  const base: AdviceInputs = {
    reforge: { currentDps: 100, projectedDps: 160, nextTier: 'Mythic' },
    research: { key: 'defensiveTraining', label: 'Defensive Training', cost: 10, credits: 20 },
    smithing: { slot: 'Helmet', cost: 50, gold: 80, gainPct: 10 },
    policy: 'Balanced'
  };

  it('ranks a big reforge first and includes all four kinds', () => {
    const o = rankAdviceOptions(base);
    expect(o.map(x => x.kind)).toEqual(['reforge', 'research', 'smithing', 'safer-policy']);
    expect(o[0].score).toBeGreaterThan(o[1].score);
  });

  it('drops unaffordable, unavailable and already-Safe options', () => {
    const o = rankAdviceOptions({
      reforge: null,
      research: { ...base.research!, credits: 1 },
      smithing: { ...base.smithing!, gold: 1 },
      policy: 'Safe'
    });
    expect(o).toEqual([]);
  });
});

describe('WallAdvisorService trigger', () => {
  let events: GameEventsService;
  let combat: any;
  let svc: WallAdvisorService;

  beforeEach(() => {
    events = new GameEventsService();
    combat = {
      isBossGated: true,
      currentBossLevel: 25,
      currentEncounter: { affixes: ['ironhide'] },
      _currentMonster: { name: 'Warlord', affixes: [] },
      monsterAttacks: [{ minDmg: 10, maxDmg: 20, attSpd: 1 }]
    };
    const pms: any = {
      player: { level: 25, EHP: 500 },
      canUpgradeWeapon: false,
      isResearchMaxed: () => false,
      getResearchUpgradeCost: () => 5,
      researchCredits: 0,
      gold: 0,
      playerSet: { slots: new Map() }
    };
    svc = new WallAdvisorService(events, combat, pms, { previousRun: null, bestPeakLevel: 25 } as any, { policy: 'Balanced' } as any);
  });

  it('speaks only after the third loss on one gate', () => {
    for (let i = 1; i < WALL_ATTEMPTS; i++) events.emit({ type: 'death' });
    expect(svc.advice).toBeNull();
    events.emit({ type: 'death' });
    expect(svc.advice!.gateLevel).toBe(25);
    expect(svc.advice!.attempts).toBe(WALL_ATTEMPTS);
    expect(svc.advice!.cause.monsterDps).toBe(15);
    expect(svc.advice!.cause.playerEhp).toBe(500);
    expect(svc.advice!.options.map(o => o.kind)).toEqual(['safer-policy']);
  });

  it('restarts the count on a different gate and clears on bossClear and rebirth', () => {
    events.emit({ type: 'death' }); events.emit({ type: 'death' });
    combat.currentBossLevel = 50;
    events.emit({ type: 'death' });
    expect(svc.advice).toBeNull();
    events.emit({ type: 'death' }); events.emit({ type: 'death' });
    expect(svc.advice!.gateLevel).toBe(50);
    events.emit({ type: 'bossClear', level: 50, firstClear: true });
    expect(svc.advice).toBeNull();
    for (let i = 0; i < 3; i++) events.emit({ type: 'death' });
    expect(svc.advice).not.toBeNull();
    events.emit({ type: 'rebirth', reforgeRank: 1 });
    expect(svc.advice).toBeNull();
  });

  it('ignores deaths off a boss gate', () => {
    combat.isBossGated = false; combat.currentBossLevel = null;
    for (let i = 0; i < 5; i++) events.emit({ type: 'death' });
    expect(svc.advice).toBeNull();
  });
});
