/** Largest seed value; seeds are unsigned 32-bit integers. */
export const MAX_SEED = 0xffff_ffff;

/** Turns any number (e.g. Math.random()) into a 32-bit seed. */
export const toSeed = (value: number): number => Math.floor(Math.abs(value) * MAX_SEED) >>> 0;

/** A fresh random seed. */
export const newSeed = (): number => toSeed(Math.random());

/** Mulberry32: a tiny deterministic PRNG, so the same seed always gives the same text. */
export const createRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
};

/** A random integer from min to max, both included. */
export const randomInt = (min: number, max: number, random: () => number): number =>
  min + Math.floor(random() * (max - min + 1));

/** A random item of a non-empty list. */
export const pick = <T,>(items: readonly T[], random: () => number): T =>
  items[randomInt(0, items.length - 1, random)] as T;

/** Fisher–Yates shuffle that returns a new array. */
export const shuffle = <T,>(items: readonly T[], random: () => number): T[] => {
  const result = [...items];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(0, index, random);
    const current = result[index] as T;
    result[index] = result[swapIndex] as T;
    result[swapIndex] = current;
  }

  return result;
};
