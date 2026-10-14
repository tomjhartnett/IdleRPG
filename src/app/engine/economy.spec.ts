import { ECONOMY_TUNING, reinforceCost, researchCost } from './economy';

describe('economy', () => {
  it('prices reinforcement by item level, growing linearly with the reinforcement level', () => {
    const k = ECONOMY_TUNING.reinforcePerItemLevel;
    expect(reinforceCost({ level: 10 }, 0)).toBe(10 * k);
    expect(reinforceCost({ level: 10 }, 2)).toBe(30 * k);
    expect(reinforceCost({ level: 10 }, 2, 0.5)).toBe(15 * k);
  });

  it('rounds fractional item levels up and floors bad input', () => {
    expect(Number.isInteger(reinforceCost({ level: 7.3 }, 1, 0.9))).toBeTrue();
    expect(reinforceCost({ level: 0 }, -1)).toBe(ECONOMY_TUNING.reinforcePerItemLevel);
  });

  it('doubles the research cost per level', () => {
    expect(researchCost(0)).toBe(ECONOMY_TUNING.researchBase);
    expect(researchCost(3)).toBe(ECONOMY_TUNING.researchBase * 8);
  });
});
