import { buildPlayerState, buildPrestigeStub, setupCombatManager, CombatSetup } from './builders';

describe('testing builders', () => {
  it('buildPrestigeStub derives paragon points spent from the given state', () => {
    const stub = buildPrestigeStub({ paragonLevel: 3, paragonSpent: { Strength: 2, Gold: 1 } });
    expect(stub.paragonLevel).toBe(3);
    expect(stub.paragonXpToNext).toBe(500);
    expect(stub.paragonPointsSpent()).toBe(3);
    expect(stub.getParagonStat('Strength')).toBe(2);
    expect(stub.getParagonStat('Xp')).toBe(0);
  });

  describe('combat setup', () => {
    let s: CombatSetup;
    beforeEach(() => { s = setupCombatManager(); });
    afterEach(() => s.combat.destroy());

    it('provides a combat manager with the same player service', () => {
      expect(s.combat).toBeTruthy();
      expect(s.players.player).toBeTruthy();
    });

    it('buildPlayerState applies hp fraction and absolute hp', () => {
      const p = buildPlayerState(s.players, { hpFraction: 0.5 });
      expect(p.currentHp).toBe(Math.floor(p.maxHp * 0.5));
      buildPlayerState(s.players, { currentHp: 1 });
      expect(p.currentHp).toBe(1);
    });
  });
});
