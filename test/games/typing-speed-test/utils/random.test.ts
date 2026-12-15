import { createRandom, MAX_SEED, newSeed, pick, randomInt, shuffle, toSeed } from '../../../../src/games/typing-speed-test/utils/random';

describe('random', () => {
  it('turns numbers into 32-bit seeds', () => {
    expect(toSeed(0)).toBe(0);
    expect(toSeed(1)).toBe(MAX_SEED);
    expect(toSeed(-0.5)).toBe(toSeed(0.5));
  });

  it('makes a fresh seed from Math.random', () => {
    jest.spyOn(Math, 'random').mockReturnValueOnce(0.25);
    expect(newSeed()).toBe(toSeed(0.25));
  });

  it('gives the same sequence for the same seed', () => {
    const first = createRandom(42);
    const second = createRandom(42);
    const values = [first(), first(), first()];

    expect([second(), second(), second()]).toEqual(values);
    values.forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    });
  });

  it('picks integers and items within range', () => {
    expect(randomInt(3, 5, () => 0)).toBe(3);
    expect(randomInt(3, 5, () => 0.999)).toBe(5);
    expect(pick(['a', 'b', 'c'], () => 0.5)).toBe('b');
  });

  it('shuffles without changing the input', () => {
    const items = [1, 2, 3, 4, 5];
    const result = shuffle(items, createRandom(7));

    expect(items).toEqual([1, 2, 3, 4, 5]);
    expect([...result].sort()).toEqual(items);
  });
});
