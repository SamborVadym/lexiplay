import { levelDistance, levelWindow, sentenceLevelFor, translationOpenAt } from '../../../../src/games/sentence-builder/utils/levels';

describe('Sentence Builder levels', () => {
  it('maps the profile’s level to A1–B2', () => {
    expect(sentenceLevelFor('beginner')).toBe('A1');
    expect(sentenceLevelFor('elementary')).toBe('A2');
    expect(sentenceLevelFor('intermediate')).toBe('B1');
    expect(sentenceLevelFor('advanced')).toBe('B2');
  });

  it('shows the translation from the start up to A2', () => {
    expect(translationOpenAt('A1')).toBe(true);
    expect(translationOpenAt('A2')).toBe(true);
    expect(translationOpenAt('B1')).toBe(false);
  });

  it('takes the level and the one below', () => {
    expect(levelWindow('A1')).toEqual(['A1']);
    expect(levelWindow('B2')).toEqual(['B1', 'B2']);
    expect(levelDistance('A1', 'B2')).toBe(3);
  });
});
