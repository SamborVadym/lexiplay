import { defaultTranslate, translate, translator } from '../../../../src/games/word-builder/utils/i18n';

describe('translate', () => {
  it('fills in placeholders and leaves unknown ones alone', () => {
    expect(translate('en', 'game.ofPossible', { total: 12 })).toBe('of 12 possible');
    expect(translate('en', 'game.ofPossible')).toBe('of {total} possible');
  });

  it('picks the English plural form', () => {
    expect(translate('en', 'minutes', { count: 1 })).toBe('1 minute');
    expect(translate('en', 'minutes', { count: 3 })).toBe('3 minutes');
  });

  it('picks the Ukrainian plural form', () => {
    const forms = [1, 2, 5, 11, 21, 22, 25].map((count) => translate('uk', 'minutesOption', { count }));
    expect(forms).toEqual(['1 хвилина', '2 хвилини', '5 хвилин', '11 хвилин', '21 хвилина', '22 хвилини', '25 хвилин']);
  });

  it('uses the "other" form when the count is missing', () => {
    expect(translate('en', 'minutes')).toBe('{count} minutes');
  });

  it('gives a translator for a language, English by default', () => {
    expect(translator('uk')('start.start')).toBe('Старт');
    expect(defaultTranslate('start.start')).toBe('Start');
  });
});
