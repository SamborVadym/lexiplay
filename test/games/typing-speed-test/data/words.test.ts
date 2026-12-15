import { COMMON_WORDS, PARAGRAPHS } from '../../../../src/games/typing-speed-test/data/words';

describe('word data', () => {
  it('has lowercase single words and unique paragraphs', () => {
    COMMON_WORDS.forEach((word) => expect(word).toMatch(/^[a-z]+$/));
    expect(new Set(COMMON_WORDS).size).toBe(COMMON_WORDS.length);
    expect(new Set(PARAGRAPHS).size).toBe(PARAGRAPHS.length);
    PARAGRAPHS.forEach((paragraph) => {
      expect(paragraph).toMatch(/^[A-Z].*[.?!]$/);
      expect(paragraph).not.toMatch(/\s{2}/);
    });
  });
});
