import { GameEventsService } from './game-events.service';
import { WALL_ATTEMPTS, WallAdvisorService, rankAdviceOptions, AdviceInputs } from './wall-advisor.service';

describe('rankAdviceOptions', () => {
  const base: AdviceInputs = {
    reforge: { currentDps: 100, projectedDps: 160, nextTier: 'Mythic' },
    research: { key: 'defensiveTraining', label: 'Defensive Training', cost: 10, credits: 20 },
    smithing: { slot: 'Helmet', cost: 50, gold: 80, gainPct: 10 },
    policy: 'Balanced'
  };

  it('ranks a big reforge first and shows at most three options', () => {
    const o = rankAdviceOptions(base);
    expect(o.map(x => x.kind)).toEqual(['reforge', 'smithing', 'research']);
    expect(o[0].score).toBeGreaterThan(o[1].score);
  });

  it('ranks unspent skill points first, then an empty relic slot, then reforge', () => {
    const o = rankAdviceOptions({ ...base, skillPoints: 4, relic: { kind: 'empty', name: 'Greed Coin' } });
    expect(o.map(x => x.kind)).toEqual(['skills', 'relic', 'reforge']);
    expect(o[0].label).toContain('4 skill points');
  });

  it('never suggests Safe when the boss is the killer, even on a risky policy', () => {
    for (const policy of ['Balanced', 'Aggressive'] as const) {
      expect(rankAdviceOptions({ ...base, policy, deathCause: 'boss' }).map(x => x.kind)).not.toContain('safer-policy');
      expect(rankAdviceOptions({ ...base, policy }).map(x => x.kind)).not.toContain('safer-policy');
    }
  });

  it('suggests Safe for mob deaths unless already Safe', () => {
    expect(rankAdviceOptions({ ...base, deathCause: 'mob' }).map(x => x.kind)).toContain('safer-policy');
    expect(rankAdviceOptions({ ...base, deathCause: 'mob', policy: 'Safe' }).map(x => x.kind)).not.toContain('safer-policy');
  });

  it('hints at the next locked feature only when nothing else is offered', () => {
    const none: AdviceInputs = { reforge: null, research: null, smithing: null, policy: 'Safe', nextLocked: { name: 'Smithing', level: 100 } };
    const o = rankAdviceOptions(none);
    expect(o.map(x => x.kind)).toEqual(['keep-pushing']);
    expect(o[0].label).toContain('Smithing unlocks at level 100');
    expect(rankAdviceOptions({ ...none, policy: 'Balanced', deathCause: 'mob' }).map(x => x.kind)).toEqual(['safer-policy']);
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
  let unlocks: any;
  let pmsRef: any;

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
    unlocks = { isUnlocked: () => true, getUnlockLevel: () => 100 };
    pmsRef = pms;
    svc = new WallAdvisorService(events, combat, pms, { previousRun: null, bestPeakLevel: 25 } as any, { policy: 'Balanced' } as any, unlocks);
  });

  it('speaks only after the third loss on one gate', () => {
    for (let i = 1; i < WALL_ATTEMPTS; i++) events.emit({ type: 'death' });
    expect(svc.advice).toBeNull();
    events.emit({ type: 'death' });
    expect(svc.advice!.gateLevel).toBe(25);
    expect(svc.advice!.attempts).toBe(WALL_ATTEMPTS);
    expect(svc.advice!.cause.monsterDps).toBe(15);
    expect(svc.advice!.cause.playerEhp).toBe(500);
    expect(svc.advice!.deathCause).toBe('boss');
    expect(svc.advice!.options.map(o => o.kind)).not.toContain('safer-policy');
  });

  it('suggests Safe when recent deaths were to regular monsters', () => {
    combat.currentBossLevel = null;
    for (let i = 0; i < WALL_ATTEMPTS; i++) events.emit({ type: 'death' });
    expect(svc.advice!.deathCause).toBe('mob');
    expect(svc.advice!.options.map(o => o.kind)).toEqual(['safer-policy']);
  });

  it('offers skills when unlocked and points are unspent, never when locked', () => {
    pmsRef.player.skillPoints = 3;
    for (let i = 0; i < WALL_ATTEMPTS; i++) events.emit({ type: 'death' });
    expect(svc.advice!.options[0].kind).toBe('skills');
    svc.clear();
    unlocks.isUnlocked = (k: string) => k !== 'skills';
    for (let i = 0; i < WALL_ATTEMPTS; i++) events.emit({ type: 'death' });
    expect(svc.advice!.options.map(o => o.kind)).not.toContain('skills');
  });

  it('offers a relic only when one is free to equip', () => {
    const relics: any = {
      getRelicsSync: () => [{ id: 'a', name: 'A', level: 3, ascended: false }, { id: 'b', name: 'B', level: 1, ascended: false }],
      getEquippedSync: () => 'a', getEquipped2Sync: () => null, secondSlotUnlocked: false
    };
    const s2 = new WallAdvisorService(events, combat, pmsRef, { previousRun: null, bestPeakLevel: 25 } as any, { policy: 'Balanced' } as any, unlocks, relics);
    for (let i = 0; i < WALL_ATTEMPTS; i++) events.emit({ type: 'death' });
    expect(s2.advice!.options.map(o => o.kind)).not.toContain('relic');
    s2.clear();
    relics.secondSlotUnlocked = true;
    for (let i = 0; i < WALL_ATTEMPTS; i++) events.emit({ type: 'death' });
    expect(s2.advice!.options.map(o => o.kind)).toContain('relic');
  });

  it('suggests nothing locked when features are locked', () => {
    unlocks.isUnlocked = () => false;
    unlocks.getUnlockLevel = (k: string) => ({ smithing: 100, research: 150, prestige: 200 } as any)[k];
    pmsRef.gold = 1000; pmsRef.researchCredits = 1000; pmsRef.canUpgradeWeapon = true;
    pmsRef.playerSet.slots.set('Helmet', { level: 10, reinforceLevel: 0 });
    for (let i = 0; i < WALL_ATTEMPTS; i++) events.emit({ type: 'death' });
    expect(svc.advice!.options.map(o => o.kind)).toEqual(['keep-pushing']);
  });

  it('suggests smithing and research when unlocked and affordable', () => {
    pmsRef.gold = 1000; pmsRef.researchCredits = 1000;
    pmsRef.playerSet.slots.set('Helmet', { level: 10, reinforceLevel: 0 });
    for (let i = 0; i < WALL_ATTEMPTS; i++) events.emit({ type: 'death' });
    const kinds = svc.advice!.options.map(o => o.kind);
    expect(kinds).toContain('smithing');
    expect(kinds).toContain('research');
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
