/**
 * Deterministic RNG Utilities
 *
 * Seeded random number generation for reproducible tests and offline simulation.
 * Uses Mulberry32 algorithm for fast, deterministic PRNG.
 */

export class SeededRandom {
  private state: number;
  private readonly initialSeed: number;

  constructor(seed: number) {
    this.initialSeed = seed;
    this.state = seed;
  }

  /**
   * Generate next random number in [0, 1)
   * Mulberry32 algorithm
   */
  next(): number {
    let t = (this.state += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Generate random integer in [min, max] (inclusive)
   */
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /**
   * Generate random float in [min, max)
   */
  nextFloat(min: number, max: number): number {
    return this.next() * (max - min) + min;
  }

  /**
   * Random boolean with given probability [0, 1]
   */
  nextBool(probability: number = 0.5): boolean {
    return this.next() < probability;
  }

  /**
   * Pick random element from array
   */
  choice<T>(array: T[]): T {
    return array[this.nextInt(0, array.length - 1)];
  }

  /**
   * Shuffle array in-place (Fisher-Yates)
   */
  shuffle<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /**
   * Reset to initial seed
   */
  reset(): void {
    this.state = this.initialSeed;
  }

  /**
   * Get current seed (for saving state)
   */
  getSeed(): number {
    return this.state;
  }

  /**
   * Set seed (for restoring state)
   */
  setSeed(seed: number): void {
    this.state = seed;
  }
}

/**
 * Global seeded RNG instance for tests
 * Use this in tests to ensure reproducibility
 */
export const testRng = new SeededRandom(12345);

/**
 * Create a new RNG with a seed derived from a string
 */
export function createRngFromString(str: string): SeededRandom {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0; // Convert to 32-bit integer
  }
  return new SeededRandom(Math.abs(hash));
}

/**
 * RNG pool for independent streams
 * Useful when you need multiple RNG streams that don't affect each other
 */
export class RngPool {
  private rngs: Map<string, SeededRandom> = new Map();
  private baseSeed: number;

  constructor(baseSeed: number) {
    this.baseSeed = baseSeed;
  }

  /**
   * Get or create RNG stream for a given key
   */
  get(key: string): SeededRandom {
    if (!this.rngs.has(key)) {
      // Derive seed from base seed and key
      const seed = this.baseSeed + createRngFromString(key).getSeed();
      this.rngs.set(key, new SeededRandom(seed));
    }
    return this.rngs.get(key)!;
  }

  /**
   * Reset all RNG streams
   */
  resetAll(): void {
    for (const rng of this.rngs.values()) {
      rng.reset();
    }
  }

  /**
   * Save state of all RNG streams
   */
  saveState(): Map<string, number> {
    const state = new Map<string, number>();
    for (const [key, rng] of this.rngs) {
      state.set(key, rng.getSeed());
    }
    return state;
  }

  /**
   * Restore state of all RNG streams
   */
  restoreState(state: Map<string, number>): void {
    for (const [key, seed] of state) {
      if (this.rngs.has(key)) {
        this.rngs.get(key)!.setSeed(seed);
      } else {
        this.rngs.set(key, new SeededRandom(seed));
      }
    }
  }
}

