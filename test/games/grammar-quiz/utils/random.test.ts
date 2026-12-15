import { createRandom, MAX_SEED, shuffle, toSeed } from '../../../../src/games/grammar-quiz/utils/random';

describe('random', () => {
  it('gives the same sequence for the same seed and stays in [0, 1)', () => {
    const a = createRandom(42);
    const b = createRandom(42);
    const values = Array.from({ length: 20 }, () => a());
    expect(values).toEqual(Array.from({ length: 20 }, () => b()));
    values.forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    });
    expect(createRandom(43)()).not.toBe(createRandom(42)());
  });

  it('turns any number into a 32-bit seed', () => {
    expect(toSeed(0)).toBe(0);
    expect(toSeed(1)).toBe(MAX_SEED);
    expect(toSeed(-0.5)).toBe(toSeed(0.5));
  });

  it('shuffles into a new array with the same items', () => {
    const items = [1, 2, 3, 4, 5, 6];
    const shuffled = shuffle(items, createRandom(7));
    expect(shuffled).not.toBe(items);
    expect([...shuffled].sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5, 6]);
    expect(shuffle(items, createRandom(7))).toEqual(shuffled);
  });
});
