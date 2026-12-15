import { DEFAULT_LEVEL, isLevel, LEVELS, parseLevel } from '../../src/utils/learner';

describe('English levels', () => {
  it('lists six levels, lowest first', () => {
    expect(LEVELS).toHaveLength(6);
    expect(LEVELS[0]).toBe('beginner');
    expect(LEVELS.at(-1)).toBe('advanced');
  });

  it('accepts only known levels', () => {
    expect(isLevel('advanced')).toBe(true);
    expect(isLevel('expert')).toBe(false);
    expect(parseLevel('elementary')).toBe('elementary');
    expect(parseLevel(42)).toBe(DEFAULT_LEVEL);
  });
});
