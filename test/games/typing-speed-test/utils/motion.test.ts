import { prefersReducedMotion } from '../../../../src/games/typing-speed-test/utils/motion';

const windowWith = (matchMedia: unknown) => ({ matchMedia }) as unknown as Window;

describe('prefersReducedMotion', () => {
  it('follows the system setting', () => {
    expect(prefersReducedMotion(windowWith(() => ({ matches: true })))).toBe(true);
    expect(prefersReducedMotion(windowWith(() => ({ matches: false })))).toBe(false);
  });

  it('is false where matchMedia is missing', () => {
    expect(prefersReducedMotion(windowWith(undefined))).toBe(false);
  });
});
