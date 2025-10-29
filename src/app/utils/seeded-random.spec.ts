import { SeededRandom, createRngFromString, RngPool, testRng } from './seeded-random';

describe('Seeded Random', () => {

  describe('Determinism', () => {
    it('should produce same sequence with same seed', () => {
      const rng1 = new SeededRandom(12345);
      const rng2 = new SeededRandom(12345);

      const sequence1 = Array.from({ length: 100 }, () => rng1.next());
      const sequence2 = Array.from({ length: 100 }, () => rng2.next());

      expect(sequence1).toEqual(sequence2);
    });

    it('should produce different sequences with different seeds', () => {
      const rng1 = new SeededRandom(12345);
      const rng2 = new SeededRandom(54321);

      const sequence1 = Array.from({ length: 100 }, () => rng1.next());
      const sequence2 = Array.from({ length: 100 }, () => rng2.next());

      expect(sequence1).not.toEqual(sequence2);
    });

    it('should reset to initial seed', () => {
      const rng = new SeededRandom(12345);
      const first = rng.next();

      rng.next(); // Advance state
      rng.next();
      rng.reset();

      const afterReset = rng.next();
      expect(afterReset).toBe(first);
    });

    it('should save and restore state correctly', () => {
      const rng = new SeededRandom(12345);

      // Generate some numbers
      rng.next();
      rng.next();
      const savedState = rng.getSeed();

      const expected = rng.next();

      // Generate more numbers to change state
      rng.next();
      rng.next();

      // Restore to saved state
      rng.setSeed(savedState);
      const restored = rng.next();

      expect(restored).toBe(expected);
    });
  });

  describe('next() - Basic RNG', () => {
    it('should generate numbers in [0, 1)', () => {
      const rng = new SeededRandom(12345);

      for (let i = 0; i < 1000; i++) {
        const val = rng.next();
        expect(val).toBeGreaterThanOrEqual(0);
        expect(val).toBeLessThan(1);
      }
    });

    it('should have good distribution', () => {
      const rng = new SeededRandom(12345);
      let belowHalf = 0;
      let aboveHalf = 0;

      for (let i = 0; i < 10000; i++) {
        if (rng.next() < 0.5) {
          belowHalf++;
        } else {
          aboveHalf++;
        }
      }

      // Should be roughly 50/50 (within 5% tolerance)
      const ratio = belowHalf / (belowHalf + aboveHalf);
      expect(ratio).toBeGreaterThan(0.45);
      expect(ratio).toBeLessThan(0.55);
    });
  });

  describe('nextInt()', () => {
    it('should generate integers in [min, max] inclusive', () => {
      const rng = new SeededRandom(12345);
      const min = 10;
      const max = 20;

      for (let i = 0; i < 1000; i++) {
        const val = rng.nextInt(min, max);
        expect(val).toBeGreaterThanOrEqual(min);
        expect(val).toBeLessThanOrEqual(max);
        expect(Number.isInteger(val)).toBe(true);
      }
    });

    it('should include both bounds', () => {
      const rng = new SeededRandom(12345);
      const results = new Set<number>();

      for (let i = 0; i < 1000; i++) {
        results.add(rng.nextInt(1, 3));
      }

      expect(results.has(1)).toBe(true);
      expect(results.has(2)).toBe(true);
      expect(results.has(3)).toBe(true);
    });

    it('should work with negative ranges', () => {
      const rng = new SeededRandom(12345);

      for (let i = 0; i < 100; i++) {
        const val = rng.nextInt(-10, -5);
        expect(val).toBeGreaterThanOrEqual(-10);
        expect(val).toBeLessThanOrEqual(-5);
      }
    });
  });

  describe('nextFloat()', () => {
    it('should generate floats in [min, max)', () => {
      const rng = new SeededRandom(12345);

      for (let i = 0; i < 1000; i++) {
        const val = rng.nextFloat(10.5, 20.5);
        expect(val).toBeGreaterThanOrEqual(10.5);
        expect(val).toBeLessThan(20.5);
      }
    });
  });

  describe('nextBool()', () => {
    it('should generate boolean with default 50% probability', () => {
      const rng = new SeededRandom(12345);
      let trueCount = 0;

      for (let i = 0; i < 10000; i++) {
        if (rng.nextBool()) trueCount++;
      }

      const ratio = trueCount / 10000;
      expect(ratio).toBeGreaterThan(0.45);
      expect(ratio).toBeLessThan(0.55);
    });

    it('should respect custom probability', () => {
      const rng = new SeededRandom(12345);
      let trueCount = 0;

      for (let i = 0; i < 10000; i++) {
        if (rng.nextBool(0.7)) trueCount++; // 70% chance
      }

      const ratio = trueCount / 10000;
      expect(ratio).toBeGreaterThan(0.65);
      expect(ratio).toBeLessThan(0.75);
    });
  });

  describe('choice()', () => {
    it('should pick elements from array', () => {
      const rng = new SeededRandom(12345);
      const array = ['a', 'b', 'c', 'd', 'e'];

      for (let i = 0; i < 100; i++) {
        const choice = rng.choice(array);
        expect(array).toContain(choice);
      }
    });

    it('should pick all elements eventually', () => {
      const rng = new SeededRandom(12345);
      const array = ['a', 'b', 'c'];
      const picked = new Set<string>();

      for (let i = 0; i < 100; i++) {
        picked.add(rng.choice(array));
      }

      expect(picked.size).toBe(3);
    });
  });

  describe('shuffle()', () => {
    it('should shuffle array deterministically', () => {
      const rng1 = new SeededRandom(12345);
      const rng2 = new SeededRandom(12345);

      const arr1 = [1, 2, 3, 4, 5];
      const arr2 = [1, 2, 3, 4, 5];

      rng1.shuffle(arr1);
      rng2.shuffle(arr2);

      expect(arr1).toEqual(arr2);
    });

    it('should contain same elements after shuffle', () => {
      const rng = new SeededRandom(12345);
      const original = [1, 2, 3, 4, 5];
      const shuffled = [...original];

      rng.shuffle(shuffled);

      expect(shuffled.sort()).toEqual(original.sort());
    });

    it('should actually shuffle (not leave in original order)', () => {
      const rng = new SeededRandom(12345);
      const original = Array.from({ length: 20 }, (_, i) => i);
      const shuffled = [...original];

      rng.shuffle(shuffled);

      // Very unlikely to stay in exact same order
      expect(shuffled).not.toEqual(original);
    });
  });

  describe('createRngFromString', () => {
    it('should create deterministic RNG from string', () => {
      const rng1 = createRngFromString('player123');
      const rng2 = createRngFromString('player123');

      expect(rng1.next()).toBe(rng2.next());
    });

    it('should create different RNGs from different strings', () => {
      const rng1 = createRngFromString('player123');
      const rng2 = createRngFromString('player456');

      expect(rng1.next()).not.toBe(rng2.next());
    });
  });

  describe('RngPool', () => {
    it('should maintain independent RNG streams', () => {
      const pool = new RngPool(12345);

      const combat = pool.get('combat');
      const loot = pool.get('loot');

      const combatVals = Array.from({ length: 10 }, () => combat.next());
      const lootVals = Array.from({ length: 10 }, () => loot.next());

      // Should be different sequences
      expect(combatVals).not.toEqual(lootVals);

      // Should be reproducible
      pool.resetAll();
      const combatVals2 = Array.from({ length: 10 }, () => combat.next());
      expect(combatVals).toEqual(combatVals2);
    });

    it('should save and restore all stream states', () => {
      const pool = new RngPool(12345);

      const combat = pool.get('combat');
      const loot = pool.get('loot');

      combat.next();
      combat.next();
      loot.next();

      const state = pool.saveState();

      const expected1 = combat.next();
      const expected2 = loot.next();

      // Advance more
      combat.next();
      loot.next();

      pool.restoreState(state);

      expect(combat.next()).toBe(expected1);
      expect(loot.next()).toBe(expected2);
    });

    it('should create new streams on demand', () => {
      const pool = new RngPool(12345);

      const stream1 = pool.get('new_stream');
      expect(stream1).toBeDefined();

      const stream2 = pool.get('new_stream');
      expect(stream2).toBe(stream1); // Same instance
    });
  });

  describe('Property Tests', () => {
    it('should never generate values outside [0, 1) over long runs', () => {
      const rng = new SeededRandom(Date.now());

      for (let i = 0; i < 100000; i++) {
        const val = rng.next();
        if (val < 0 || val >= 1) {
          fail(`Generated value outside [0, 1): ${val}`);
        }
      }
    });

    it('should generate full range of values', () => {
      const rng = new SeededRandom(12345);
      let hasLow = false;
      let hasMid = false;
      let hasHigh = false;

      for (let i = 0; i < 10000; i++) {
        const val = rng.next();
        if (val < 0.33) hasLow = true;
        if (val >= 0.33 && val < 0.66) hasMid = true;
        if (val >= 0.66) hasHigh = true;
      }

      expect(hasLow).toBe(true);
      expect(hasMid).toBe(true);
      expect(hasHigh).toBe(true);
    });

    it('should have low autocorrelation', () => {
      const rng = new SeededRandom(12345);
      const values = Array.from({ length: 1000 }, () => rng.next());

      // Values shouldn't be strongly correlated with neighbors
      let matches = 0;
      for (let i = 0; i < values.length - 1; i++) {
        if (Math.abs(values[i] - values[i + 1]) < 0.01) {
          matches++;
        }
      }

      // Should have very few close neighbors
      expect(matches).toBeLessThan(50);
    });
  });
});

