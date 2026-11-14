/**
 * The single random-number source for engine, services and utils.
 * It reads the global Math.random at call time, so withSeededRandom() and test
 * stubs of Math.random keep working; tests may also spy on this one function.
 */
export function random(): number {
  return Math.random();
}
