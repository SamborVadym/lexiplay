import { translate, translator } from '../../../../src/games/picture-match/utils/i18n';

describe('Picture Match texts', () => {
  it('fills placeholders and plural forms in both languages', () => {
    expect(translate('en', 'round.stars', { count: 1 })).toBe('1 star');
    expect(translator('uk')('round.stars', { count: 3 })).toBe('3 зірки');
    expect(translator('uk')('round.stars', { count: 5 })).toBe('5 зірок');
  });
});
