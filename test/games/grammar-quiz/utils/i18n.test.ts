import { translate, translator } from '../../../../src/games/grammar-quiz/utils/i18n';

describe('the quiz translator', () => {
  it('fills placeholders and keeps unknown ones', () => {
    expect(translate('en', 'question.progress', { current: 2, total: 10 })).toBe('Question 2 of 10');
    expect(translator('uk')('question.progress', { current: 2, total: 10 })).toBe('Запитання 2 з 10');
    expect(translate('en', 'question.progress', { current: 2 })).toBe('Question 2 of {total}');
  });
});
