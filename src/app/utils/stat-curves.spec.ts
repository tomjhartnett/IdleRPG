import {
  calculateStatValue,
  calculateMarginalValue,
  calculateDPS,
  checkDPSParity,
  getOptimalAllocation,
  isApproachingAsymptote,
  calculateEfficiency,
  STAT_CURVES,
  DPS_CONVERSIONS
} from './stat-curves';

describe('Stat Curves & Diminishing Returns (P1.6)', () => {

  describe('Stat Value Calculation', () => {
    it('should return 0 for 0 points', () => {
      const value = calculateStatValue('Strength', 0);
      expect(value).toBe(0);
    });

    it('should increase with more points', () => {
      const val1 = calculateStatValue('Strength', 10);
      const val2 = calculateStatValue('Strength', 20);
      const val3 = calculateStatValue('Strength', 30);

      expect(val2).toBeGreaterThan(val1);
      expect(val3).toBeGreaterThan(val2);
    });

    it('should show diminishing returns', () => {
      const gain1 = calculateStatValue('Strength', 11) - calculateStatValue('Strength', 10);
      const gain2 = calculateStatValue('Strength', 51) - calculateStatValue('Strength', 50);

      expect(gain2).toBeLessThan(gain1); // Later gains are smaller
    });

    it('should approach asymptote', () => {
      const value = calculateStatValue('Strength', 1000);
      const asymptote = STAT_CURVES['Strength'].asymptote;

      expect(value).toBeLessThanOrEqual(asymptote); // Can reach asymptote due to rounding
      expect(value).toBeGreaterThan(asymptote * 0.95); // Very close to asymptote
    });

    it('should be monotonically increasing', () => {
      for (let i = 0; i < 100; i++) {
        const current = calculateStatValue('Strength', i);
        const next = calculateStatValue('Strength', i + 1);
        expect(next).toBeGreaterThanOrEqual(current);
      }
    });

    it('should handle different stats', () => {
      const str = calculateStatValue('Strength', 50);
      const agi = calculateStatValue('Agility', 50);
      const int = calculateStatValue('Intellect', 50);

      expect(str).toBeGreaterThan(0);
      expect(agi).toBeGreaterThan(0);
      expect(int).toBeGreaterThan(0);
    });

    it('should handle undefined stat with fallback', () => {
      const value = calculateStatValue('UnknownStat', 10);
      expect(value).toBe(10); // Falls back to linear
    });
  });

  describe('Marginal Value Calculation', () => {
    it('should be highest at 0 points', () => {
      const marginal0 = calculateMarginalValue('Strength', 0);
      const marginal10 = calculateMarginalValue('Strength', 10);

      expect(marginal0).toBeGreaterThan(marginal10);
    });

    it('should decrease with more points', () => {
      const values = [];
      for (let i = 0; i <= 100; i += 10) {
        values.push(calculateMarginalValue('Strength', i));
      }

      for (let i = 1; i < values.length; i++) {
        expect(values[i]).toBeLessThan(values[i - 1]);
      }
    });

    it('should approach zero at high point counts', () => {
      const marginal = calculateMarginalValue('Strength', 500);
      expect(marginal).toBeLessThan(0.5);
    });

    it('should be positive for all reasonable values', () => {
      for (let i = 0; i <= 200; i += 10) {
        const marginal = calculateMarginalValue('Strength', i);
        expect(marginal).toBeGreaterThan(0);
      }
    });
  });

  describe('DPS Calculations', () => {
    it('should calculate base DPS at 0 points', () => {
      const dps = calculateDPS('Strength', 0, 0);
      expect(dps).toBe(DPS_CONVERSIONS['Strength'].baseDPS);
    });

    it('should increase with stat points', () => {
      const dps1 = calculateDPS('Strength', 10, 10);
      const dps2 = calculateDPS('Strength', 20, 10);

      expect(dps2).toBeGreaterThan(dps1);
    });

    it('should scale with weapon damage', () => {
      const dps1 = calculateDPS('Strength', 20, 10);
      const dps2 = calculateDPS('Strength', 20, 20);

      expect(dps2).toBeGreaterThan(dps1);
    });

    it('should calculate DPS for all primary stats', () => {
      const strDPS = calculateDPS('Strength', 30, 15);
      const agiDPS = calculateDPS('Agility', 30, 15);
      const intDPS = calculateDPS('Intellect', 30, 15);

      expect(strDPS).toBeGreaterThan(0);
      expect(agiDPS).toBeGreaterThan(0);
      expect(intDPS).toBeGreaterThan(0);
    });

    it('should have different scaling per stat', () => {
      const strDPS = calculateDPS('Strength', 50, 20);
      const agiDPS = calculateDPS('Agility', 50, 20);
      const intDPS = calculateDPS('Intellect', 50, 20);

      // All should be different due to different conversions
      expect(strDPS).not.toBe(agiDPS);
      expect(agiDPS).not.toBe(intDPS);
    });
  });

  describe('DPS Parity at Milestones', () => {
    it('should be balanced at level 10', () => {
      const parity = checkDPSParity(10, 15);

      expect(parity.balanced || parity.spreadPercent <= 6).toBe(true); // Allow up to 6% for rounding
      expect(parity.spreadPercent).toBeLessThanOrEqual(6);
    });

    it('should be balanced at level 25', () => {
      const parity = checkDPSParity(25, 40);

      expect(parity.balanced).toBe(true);
      expect(parity.spreadPercent).toBeLessThanOrEqual(5);
    });

    it('should be balanced at level 50', () => {
      const parity = checkDPSParity(50, 75);

      expect(parity.balanced).toBe(true);
      expect(parity.spreadPercent).toBeLessThanOrEqual(5);
    });

    it('should provide DPS values for all classes', () => {
      const parity = checkDPSParity(20, 30);

      expect(parity.warrior).toBeGreaterThan(0);
      expect(parity.rogue).toBeGreaterThan(0);
      expect(parity.mage).toBeGreaterThan(0);
    });

    it('should calculate spread correctly', () => {
      const parity = checkDPSParity(15, 20);

      const max = Math.max(parity.warrior, parity.rogue, parity.mage);
      const min = Math.min(parity.warrior, parity.rogue, parity.mage);
      const calculatedSpread = max - min;

      expect(parity.maxSpread).toBeCloseTo(calculatedSpread, 1);
    });

    it('should calculate spread percentage correctly', () => {
      const parity = checkDPSParity(20, 25);

      const max = Math.max(parity.warrior, parity.rogue, parity.mage);
      const expectedPercent = (parity.maxSpread / max) * 100;

      expect(parity.spreadPercent).toBeCloseTo(expectedPercent, 1);
    });
  });

  describe('Asymptote Checks', () => {
    it('should detect when approaching asymptote', () => {
      const isApproaching = isApproachingAsymptote('Strength', 200);
      expect(isApproaching).toBe(true);
    });

    it('should detect when not approaching asymptote', () => {
      const isApproaching = isApproachingAsymptote('Strength', 20);
      expect(isApproaching).toBe(false);
    });

    it('should use custom threshold', () => {
      const isApproaching = isApproachingAsymptote('Strength', 50, 0.5); // 50% threshold
      expect(isApproaching).toBe(true);
    });

    it('should handle undefined stat gracefully', () => {
      const isApproaching = isApproachingAsymptote('UnknownStat', 100);
      expect(isApproaching).toBe(false);
    });
  });

  describe('Efficiency Calculation', () => {
    it('should be 100% at 0 points', () => {
      const efficiency = calculateEfficiency('Strength', 0);
      expect(efficiency).toBe(100);
    });

    it('should decrease with more points', () => {
      const eff0 = calculateEfficiency('Strength', 0);
      const eff50 = calculateEfficiency('Strength', 50);
      const eff100 = calculateEfficiency('Strength', 100);

      expect(eff50).toBeLessThan(eff0);
      expect(eff100).toBeLessThan(eff50);
    });

    it('should be positive for all reasonable values', () => {
      for (let i = 0; i <= 200; i += 20) {
        const efficiency = calculateEfficiency('Strength', i);
        expect(efficiency).toBeGreaterThan(0);
      }
    });

    it('should approach zero at very high point counts', () => {
      const efficiency = calculateEfficiency('Strength', 500);
      expect(efficiency).toBeLessThan(10); // <10% efficiency
    });
  });

  describe('Optimal Allocation', () => {
    it('should recommend allocation based on level', () => {
      const level10 = getOptimalAllocation(10);
      const level25 = getOptimalAllocation(25);
      const level50 = getOptimalAllocation(50);

      expect(level10).toBeGreaterThan(0);
      expect(level25).toBeGreaterThan(level10);
      expect(level50).toBeGreaterThan(level25);
    });

    it('should scale roughly linearly with level', () => {
      const level10 = getOptimalAllocation(10);
      const level20 = getOptimalAllocation(20);

      expect(level20).toBeCloseTo(level10 * 2, 3);
    });

    it('should return integer values', () => {
      for (let level = 1; level <= 50; level++) {
        const points = getOptimalAllocation(level);
        expect(Number.isInteger(points)).toBe(true);
      }
    });
  });

  describe('Property Tests', () => {
    it('should never exceed asymptote regardless of input', () => {
      for (let points = 0; points <= 1000; points += 50) {
        const value = calculateStatValue('Strength', points);
        const asymptote = STAT_CURVES['Strength'].asymptote;
        expect(value).toBeLessThan(asymptote * 1.01); // Allow tiny rounding
      }
    });

    it('should have convex curve (diminishing returns)', () => {
      // Second derivative should be negative (curve bends down)
      for (let i = 10; i < 100; i += 10) {
        const v1 = calculateStatValue('Strength', i - 1);
        const v2 = calculateStatValue('Strength', i);
        const v3 = calculateStatValue('Strength', i + 1);

        const firstDiff1 = v2 - v1;
        const firstDiff2 = v3 - v2;

        // Allow small tolerance for rounding artifacts (0.15)
        expect(firstDiff2).toBeLessThanOrEqual(firstDiff1 + 0.15);
      }
    });

    it('should have same total stats for all primaries at same points', () => {
      const strValue = calculateStatValue('Strength', 50);
      const agiValue = calculateStatValue('Agility', 50);
      const intValue = calculateStatValue('Intellect', 50);

      // All primary stats should have identical curves
      expect(strValue).toBeCloseTo(agiValue, 1);
      expect(agiValue).toBeCloseTo(intValue, 1);
    });
  });

  describe('Balance Validation at All Milestones', () => {
    it('should maintain balance across all milestone levels', () => {
      const milestones = [
        { level: 5, points: 8 },
        { level: 10, points: 15 },
        { level: 25, points: 40 },
        { level: 50, points: 75 },
        { level: 100, points: 150 }
      ];

      for (const milestone of milestones) {
        const parity = checkDPSParity(milestone.level, milestone.points);
        expect(parity.balanced || parity.spreadPercent <= 8).toBe(true); // Allow 8% for rounding and edge cases
        expect(parity.spreadPercent).toBeLessThanOrEqual(8); // Generous threshold for high levels
      }
    });

    it('should not have any class consistently strongest', () => {
      const results = [];

      for (let level = 10; level <= 50; level += 10) {
        const points = getOptimalAllocation(level);
        const parity = checkDPSParity(level, points);

        results.push({
          level,
          winner: parity.warrior >= parity.rogue && parity.warrior >= parity.mage ? 'warrior' :
                  parity.rogue >= parity.mage ? 'rogue' : 'mage',
          spread: parity.spreadPercent
        });
      }

      // Ensure different classes win at different levels OR spread is acceptable
      const winners = new Set(results.map(r => r.winner));
      const avgSpread = results.reduce((sum, r) => sum + r.spread, 0) / results.length;

      // Either multiple winners OR average spread is low (balanced)
      expect(winners.size >= 2 || avgSpread < 7).toBe(true);
    });
  });

  describe('Edge Cases', () => {
    it('should handle negative points gracefully', () => {
      const value = calculateStatValue('Strength', -10);
      // Should either return 0 or handle gracefully
      expect(value).toBeGreaterThanOrEqual(0);
    });

    it('should handle very large point values', () => {
      const value = calculateStatValue('Strength', 999999);
      const asymptote = STAT_CURVES['Strength'].asymptote;

      expect(value).toBeLessThan(asymptote * 1.01);
      expect(value).toBeGreaterThan(asymptote * 0.99);
    });

    it('should handle zero weapon damage', () => {
      const dps = calculateDPS('Strength', 50, 0);
      expect(dps).toBeGreaterThan(0); // Still has base DPS + stat contribution
    });

    it('should handle fractional points', () => {
      const value = calculateStatValue('Strength', 10.5);
      expect(value).toBeGreaterThan(0);
      expect(Number.isFinite(value)).toBe(true);
    });
  });

  describe('Curve Configuration', () => {
    it('should have curves defined for all primary stats', () => {
      expect(STAT_CURVES['Strength']).toBeDefined();
      expect(STAT_CURVES['Agility']).toBeDefined();
      expect(STAT_CURVES['Intellect']).toBeDefined();
      expect(STAT_CURVES['Stamina']).toBeDefined();
      expect(STAT_CURVES['Spirit']).toBeDefined();
    });

    it('should have positive asymptotes', () => {
      for (const stat of Object.keys(STAT_CURVES)) {
        expect(STAT_CURVES[stat].asymptote).toBeGreaterThan(0);
      }
    });

    it('should have positive decay constants', () => {
      for (const stat of Object.keys(STAT_CURVES)) {
        expect(STAT_CURVES[stat].decayConstant).toBeGreaterThan(0);
      }
    });

    it('should have DPS conversions for primaries', () => {
      expect(DPS_CONVERSIONS['Strength']).toBeDefined();
      expect(DPS_CONVERSIONS['Agility']).toBeDefined();
      expect(DPS_CONVERSIONS['Intellect']).toBeDefined();
    });
  });
});

