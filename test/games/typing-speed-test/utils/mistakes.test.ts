import {
  buildPracticeText,
  keyLabel,
  missedKeys,
  missedWords,
  PRACTICE_MIN_LENGTH,
} from '../../../../src/games/typing-speed-test/utils/mistakes';

const TEXT = 'The cat sat. The dog ran.';

describe('missedWords', () => {
  it('lists words with mistakes once, in text order, with how many letters were missed', () => {
    // "cat" (4, 5), "The" twice (0 and 13), "ran." (21)
    expect(missedWords(TEXT, [0, 4, 5, 13, 21])).toEqual([
      { word: 'The', count: 2 },
      { word: 'cat', count: 2 },
      { word: 'ran.', count: 1 },
    ]);
  });

  it('counts a missed space for the word before it', () => {
    expect(missedWords(TEXT, [3])).toEqual([{ word: 'The', count: 1 }]);
  });

  it('is empty without mistakes', () => {
    expect(missedWords(TEXT, [])).toEqual([]);
  });

  it('skips chunks that are only spaces', () => {
    expect(missedWords('  a', [0])).toEqual([]);
  });
});

describe('missedKeys', () => {
  it('counts the expected letters, case-insensitive, most missed first', () => {
    // T, c, a, T, r
    expect(missedKeys(TEXT, [0, 4, 5, 13, 21])).toEqual([
      { key: 't', count: 2 },
      { key: 'a', count: 1 },
      { key: 'c', count: 1 },
      { key: 'r', count: 1 },
    ]);
  });

  it('names a space and ignores positions outside the text', () => {
    expect(missedKeys(TEXT, [3, 999])).toEqual([{ key: 'space', count: 1 }]);
  });

  it('keeps only the top keys', () => {
    expect(missedKeys('abcdefgh', [0, 1, 2, 3, 4, 5, 6, 7])).toHaveLength(6);
    expect(missedKeys('abc', [0, 1, 2], 2)).toHaveLength(2);
  });
});

describe('keyLabel', () => {
  it('shows a space as a word', () => {
    expect(keyLabel(' ')).toBe('space');
    expect(keyLabel('e')).toBe('e');
  });
});

describe('buildPracticeText', () => {
  it('repeats the words in a seeded order until the text is long enough', () => {
    const text = buildPracticeText(['cat', 'dog'], 42);

    expect(text.length).toBeGreaterThanOrEqual(PRACTICE_MIN_LENGTH - 1);
    expect(new Set(text.split(' '))).toEqual(new Set(['cat', 'dog']));
    expect(buildPracticeText(['cat', 'dog'], 42)).toBe(text);
  });

  it('is empty without words', () => {
    expect(buildPracticeText([], 1)).toBe('');
  });
});
