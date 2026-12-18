import { translate, translator } from '../../../../src/games/sentence-builder/utils/i18n';

describe('the Sentence Builder translator', () => {
  it('fills placeholders and keeps unknown ones', () => {
    expect(translate('en', 'board.progress', { current: 2, total: 10 })).toBe('Sentence 2 of 10');
    expect(translator('uk')('board.progress', { current: 2, total: 10 })).toBe('Речення 2 з 10');
    expect(translate('en', 'board.progress', { current: 2 })).toBe('Sentence 2 of {total}');
  });
});
