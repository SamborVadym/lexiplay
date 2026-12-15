import { isPlainInflection } from '../../../../src/games/word-builder/utils/inflections';

const known = new Set(['game', 'mess', 'hate', 'own', 'see', 'seed', 'free', 'news', 'new']);

describe('isPlainInflection', () => {
  it('spots a plural made by adding s', () => {
    expect(isPlainInflection('games', known)).toBe(true);
  });
  it('spots a past tense made by adding ed', () => {
    expect(isPlainInflection('owned', known)).toBe(true);
  });
  it('spots a past tense made by adding d to a word ending in e', () => {
    expect(isPlainInflection('hated', known)).toBe(true);
  });
  it('does not treat other words as inflections', () => {
    expect(isPlainInflection('mes', known)).toBe(false); // too short for a base
    expect(isPlainInflection('mess', known)).toBe(false); // "mes" is not listed
    expect(isPlainInflection('game', known)).toBe(false);
    expect(isPlainInflection('messes', known)).toBe(false); // es plurals are not covered
  });
  it('does not read seed or freed as see+d or free+d', () => {
    expect(isPlainInflection('seed', known)).toBe(false);
    expect(isPlainInflection('freed', known)).toBe(false);
  });
});
