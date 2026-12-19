import { translate, translator } from '../../../../src/games/memory-match/utils/i18n';

describe('Memory Match texts', () => {
  it('fills placeholders and plural forms in both languages', () => {
    expect(translate('en', 'results.wrong', { count: 1 })).toBe('1 wrong pair');
    expect(translator('uk')('results.wrong', { count: 3 })).toBe('3 хибні пари');
    expect(translator('uk')('results.wrong', { count: 5 })).toBe('5 хибних пар');
  });
});
