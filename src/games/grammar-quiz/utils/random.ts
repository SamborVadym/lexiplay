/** Largest seed value; seeds are unsigned 32-bit integers. */
export const MAX_SEED = 0xffff_ffff;

/** Turns any number (e.g. Math.random()) into a 32-bit seed. */
export const toSeed = (value: number): number => Math.floor(Math.abs(value) * MAX_SEED) >>> 0;

/** Mulberry32: a tiny deterministic PRNG, so the same seed always gives the same sequence. */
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

/** Fisher–Yates shuffle that returns a new array. */
export const shuffle = <T,>(items: readonly T[], random: () => number): T[] => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = result[index] as T;
    result[index] = result[swapIndex] as T;
    result[swapIndex] = current;
  }
  return result;
};
