import { isTouchScreen } from '../../src/utils/touch';

const windowWith = (matchMedia: unknown) => ({ matchMedia }) as unknown as Window;

describe('isTouchScreen', () => {
  it('is true for a coarse pointer', () => {
    const matchMedia = jest.fn(() => ({ matches: true }));
    expect(isTouchScreen(windowWith(matchMedia))).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith('(pointer: coarse)');
  });

  it('is false for a mouse', () => {
    expect(isTouchScreen(windowWith(() => ({ matches: false })))).toBe(false);
  });

  it('is false where matchMedia is missing', () => {
    expect(isTouchScreen(windowWith(undefined))).toBe(false);
    expect(isTouchScreen(undefined)).toBe(false);
  });
});
