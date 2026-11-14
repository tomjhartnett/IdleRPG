import { rollAttack, withSeededRandom } from './combat-math';

describe('combat-math', () => {
  describe('rollAttack', () => {
    const attack = { minDmg: 10, maxDmg: 20, attSpd: 1 };

    it('returns the minimum at random 0 and the maximum just under 1 (inclusive range)', () => {
      const spy = spyOn(Math, 'random');
      spy.and.returnValues(0.99, 0); // crit roll, damage roll
      expect(rollAttack(attack, 0).damage).toBe(10);
      spy.and.returnValues(0.99, 0.999999);
      expect(rollAttack(attack, 0).damage).toBe(20);
    });

    it('never crits at 0% chance and always crits at 100%', () => {
      const spy = spyOn(Math, 'random');
      spy.and.returnValues(0.9999, 0);
      expect(rollAttack(attack, 0).wasCrit).toBeFalse();
      spy.and.returnValues(0.9999, 0);
      expect(rollAttack(attack, 100).wasCrit).toBeTrue();
    });

    it('doubles damage on a crit and adds the relic bonus to the multiplier', () => {
      const spy = spyOn(Math, 'random');
      spy.and.returnValues(0, 0);
      expect(rollAttack(attack, 50).damage).toBe(20);
      spy.and.returnValues(0, 0);
      expect(rollAttack(attack, 50, 0.5).damage).toBe(25);
    });

    it('tolerates swapped min and max', () => {
      spyOn(Math, 'random').and.returnValues(0.99, 0);
      expect(rollAttack({ minDmg: 20, maxDmg: 10, attSpd: 1 }, 0).damage).toBe(10);
    });
  });

  describe('withSeededRandom', () => {
    it('produces the same stream for the same seed', () => {
      const run = (seed: number) => withSeededRandom(seed, () => [Math.random(), Math.random(), Math.random()]);
      expect(run(42)).toEqual(run(42));
      expect(run(42)).not.toEqual(run(43));
    });

    it('yields values in [0, 1)', () => {
      withSeededRandom(7, () => {
        for (let i = 0; i < 100; i++) {
          const v = Math.random();
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThan(1);
        }
      });
    });

    it('returns fn result and restores Math.random', () => {
      const original = Math.random;
      expect(withSeededRandom(1, () => 'done')).toBe('done');
      expect(Math.random).toBe(original);
    });

    it('restores Math.random even when fn throws', () => {
      const original = Math.random;
      expect(() => withSeededRandom(1, () => { throw new Error('boom'); })).toThrowError('boom');
      expect(Math.random).toBe(original);
    });
  });
});
