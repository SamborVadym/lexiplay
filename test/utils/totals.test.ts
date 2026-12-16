import { parseTotals } from '../../src/utils/totals';

const GOOD = { rounds: 600, tests: 12, words_found: 9000, best_words: [{ minutes: 3, words: 41 }], best_wpm: [{ seconds: 60, wpm: 85.5 }] };

describe('parseTotals', () => {
  it('reads the database answer as records', () => {
    expect(parseTotals(GOOD)).toEqual({
      rounds: 600,
      tests: 12,
      wordsFound: 9000,
      bestWords: [{ minutes: 3, words: 41 }],
      bestWpm: [{ seconds: 60, wpm: 85.5 }],
    });
  });

  it.each([
    ['not an object', 'x'],
    ['null', null],
    ['a negative count', { ...GOOD, rounds: -1 }],
    ['a missing count', { ...GOOD, tests: undefined }],
    ['records that are not a list', { ...GOOD, best_words: 'x' }],
    ['a record that is not an object', { ...GOOD, best_wpm: ['x'] }],
    ['a record with a bad number', { ...GOOD, best_wpm: [{ seconds: 60, wpm: 'fast' }] }],
  ])('rejects %s', (_name, value) => {
    expect(parseTotals(value)).toBeNull();
  });
});
