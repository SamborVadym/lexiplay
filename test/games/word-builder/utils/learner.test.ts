import { DEFAULT_LEVEL, LEVELS, parseLevel, wantsTranslation } from '../../../../src/games/word-builder/utils/learner';

describe('wantsTranslation', () => {
  it('is true up to pre-intermediate and false above', () => {
    expect(LEVELS.map(({ value }) => wantsTranslation(value))).toEqual([true, true, true, false, false, false]);
  });
});

describe('parseLevel', () => {
  it('keeps a known level and defaults otherwise', () => {
    expect(parseLevel('advanced')).toBe('advanced');
    expect(parseLevel('expert')).toBe(DEFAULT_LEVEL);
    expect(parseLevel(undefined)).toBe(DEFAULT_LEVEL);
  });
});
