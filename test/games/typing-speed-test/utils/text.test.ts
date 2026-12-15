import { COMMON_WORDS, PARAGRAPHS } from '../../../../src/games/typing-speed-test/data/words';
import { createRandom } from '../../../../src/games/typing-speed-test/utils/random';
import {
  addPunctuation,
  capitalize,
  generateParagraphs,
  generateText,
  generateWords,
  isTextVariant,
  MIN_PARAGRAPHS_LENGTH,
  splitIntoWords,
  TEXT_VARIANTS,
  variantLabel,
  WORD_COUNT,
} from '../../../../src/games/typing-speed-test/utils/text';

const sequence = (values: number[]) => {
  let index = 0;
  return () => values[index++ % values.length] as number;
};

describe('text variants', () => {
  it('recognises variants and their labels', () => {
    expect(TEXT_VARIANTS.map(({ id }) => id)).toEqual(['paragraphs', 'punctuation']);
    expect(isTextVariant('paragraphs')).toBe(true);
    expect(isTextVariant('quotes')).toBe(false);
    expect(variantLabel('punctuation')).toBe('Punctuation & numbers');
    expect(variantLabel('other' as never)).toBe('other');
  });
});

describe('generateWords', () => {
  it('returns common words without repeating one twice in a row', () => {
    const words = generateWords(300, createRandom(1));

    expect(words).toHaveLength(300);
    words.forEach((word, index) => {
      expect(COMMON_WORDS).toContain(word);
      expect(word).not.toBe(words[index - 1]);
    });
  });

  it('skips a repeated pick', () => {
    expect(generateWords(2, sequence([0, 0, 0.5]))).toEqual([
      COMMON_WORDS[0],
      COMMON_WORDS[Math.floor(0.5 * COMMON_WORDS.length)],
    ]);
  });
});

describe('addPunctuation', () => {
  it('capitalises the first word and ends the text with a mark', () => {
    // 0.5: no number, no sentence end, no comma.
    const result = addPunctuation(['hello', 'big', 'world'], () => 0.5);

    expect(result[0]).toBe('Hello');
    expect(result[1]).toBe('big');
    expect(result[2]).toMatch(/^world[.?!]$/);
  });

  it('adds numbers, commas and sentence ends', () => {
    // word 1: number (0.05 -> 0.0 gives 1), no end (0.9), comma (0.05)
    // word 2: no number (0.9), ends sentence (0.05), ending pick (0)
    // word 3: no number (0.9), capitalised, last word, ending pick (0)
    const random = sequence([0.05, 0, 0.9, 0.05, 0.9, 0.05, 0, 0.9, 0]);
    expect(addPunctuation(['one', 'two', 'three'], random)).toEqual(['1,', 'two.', 'Three.']);
  });

  it('capitalises words', () => {
    expect(capitalize('apple')).toBe('Apple');
    expect(capitalize('')).toBe('');
  });
});

describe('generateParagraphs', () => {
  it('repeats shuffled paragraphs and marks where each one starts', () => {
    const { text, paragraphStarts } = generateParagraphs(MIN_PARAGRAPHS_LENGTH, createRandom(3));

    expect(text.length).toBeGreaterThanOrEqual(MIN_PARAGRAPHS_LENGTH);
    PARAGRAPHS.forEach((paragraph) => expect(text).toContain(paragraph));
    expect(paragraphStarts.length).toBeGreaterThanOrEqual(PARAGRAPHS.length - 1);
    paragraphStarts.forEach((start) => {
      expect(text[start - 1]).toBe(' ');
      expect(PARAGRAPHS.some((paragraph) => text.startsWith(paragraph, start))).toBe(true);
    });
  });
});

describe('generateText', () => {
  it('builds each variant and repeats for the same seed', () => {
    const punctuation = generateText('punctuation', 9);

    expect(punctuation.text.split(' ')).toHaveLength(WORD_COUNT);
    expect(punctuation.paragraphStarts).toEqual([]);
    expect(generateText('punctuation', 9)).toEqual(punctuation);
    expect(generateText('punctuation', 9).text).toMatch(/^[A-Z0-9]/);
    expect(generateText('punctuation', 9).text).toMatch(/[.?!]$/);
    expect(generateText('paragraphs', 9).text.length).toBeGreaterThanOrEqual(MIN_PARAGRAPHS_LENGTH);
  });
});

describe('splitIntoWords', () => {
  it('keeps trailing spaces and start positions', () => {
    expect(splitIntoWords('ab cd  e')).toEqual([
      { start: 0, text: 'ab ' },
      { start: 3, text: 'cd  ' },
      { start: 7, text: 'e' },
    ]);
    expect(splitIntoWords(' a')).toEqual([
      { start: 0, text: ' ' },
      { start: 1, text: 'a' },
    ]);
  });
});
