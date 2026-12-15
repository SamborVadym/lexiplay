import { defaultAppearance, isAppearance, textSizeStyle } from '../../../../src/games/typing-speed-test/utils/appearance';

describe('appearance', () => {
  it('accepts only a known text size', () => {
    expect(isAppearance(defaultAppearance)).toBe(true);
    expect(isAppearance({ textSize: 'large' })).toBe(true);
    expect(isAppearance({ textSize: 'huge' })).toBe(false);
    expect(isAppearance({})).toBe(false);
    expect(isAppearance(null)).toBe(false);
    expect(isAppearance('dark')).toBe(false);
  });

  it('gives each text size its classes and line height', () => {
    expect(textSizeStyle('small')).toMatchObject({ lineHeightPx: 40, paragraphBreak: 'h-10' });
    expect(textSizeStyle('medium').box).toContain('text-2xl');
    expect(textSizeStyle('large').lineHeightPx).toBe(56);
  });

  it('uses shorter lines on a narrow screen', () => {
    expect(textSizeStyle('medium', true)).toMatchObject({ box: 'h-40 text-lg leading-10', lineHeightPx: 40 });
    // The box always shows a whole number of lines.
    for (const size of ['small', 'medium', 'large'] as const) {
      const { box, lineHeightPx } = textSizeStyle(size, true);
      const height = Number(/h-(\d+)/.exec(box)?.[1]) * 4;
      expect(height % lineHeightPx).toBe(0);
    }
  });
});
