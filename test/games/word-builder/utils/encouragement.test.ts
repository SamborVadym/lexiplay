import { encouragement } from '../../../../src/games/word-builder/utils/encouragement';
import { translator } from '../../../../src/games/word-builder/utils/i18n';

describe('encouragement', () => {
  it('picks a tier by the share of possible words found', () => {
    expect(encouragement(0, 40)).toBe('Every word counts. Try again!');
    expect(encouragement(4, 40)).toBe('Every word counts. Try again!');
    expect(encouragement(8, 40)).toBe('Good start, keep going!');
    expect(encouragement(16, 40)).toBe('Nice work! Not far from the top now.');
    expect(encouragement(30, 40)).toBe('Great job, you really know your words!');
    expect(encouragement(38, 40)).toBe('Amazing! You found almost everything!');
  });

  it('adds a line for a new personal best, but not for an empty round', () => {
    expect(encouragement(30, 40, true)).toBe('New personal best! Great job, you really know your words!');
    expect(encouragement(0, 40, true)).toBe('Every word counts. Try again!');
  });

  it('copes with no possible words', () => {
    expect(encouragement(0, 0)).toBe('Every word counts. Try again!');
  });
});

describe('encouragement in Ukrainian', () => {
  it('is translated, also with a new best', () => {
    const t = translator('uk');
    expect(encouragement(0, 100, false, t)).toBe('Кожне слово має значення. Спробуй ще раз!');
    expect(encouragement(95, 100, true, t)).toBe('Новий особистий рекорд! Чудово! Ти знайшов майже все!');
  });
});
