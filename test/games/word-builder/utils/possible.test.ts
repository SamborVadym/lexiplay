import { possibleWords, resultWords, totalWords } from '../../../../src/games/word-builder/utils/possible';
import { loadDictionary } from '../../../../src/games/word-builder/data/words';

describe('possibleWords', () => {
  const dictionary = new Set(['tea', 'ear', 'at', 'teacher', 'rare', 'each', 'xyz']);

  it('lists words that follow the rules for the big word, longest first', () => {
    // each, ear, tea: long enough and buildable. "at" is too short, "teacher" is the big word,
    // "rare" needs two r's and "xyz" has unavailable letters.
    expect(possibleWords('teacher', dictionary)).toEqual(['each', 'ear', 'tea']);
  });

  it('is empty before a round starts', () => {
    expect(possibleWords('', dictionary)).toEqual([]);
  });

  it('gives a sensible list with the real dictionary', async () => {
    const words = possibleWords('misunderstanding', await loadDictionary());
    expect(words.length).toBeGreaterThanOrEqual(25);
    expect(words).toContain('stand');
  });
});

describe('resultWords', () => {
  it('marks found and missed words, longest first', () => {
    expect(resultWords(['each', 'ear', 'tea'], ['tea'])).toEqual([
      { word: 'each', found: false },
      { word: 'ear', found: false },
      { word: 'tea', found: true },
    ]);
  });

  it('includes found words that are not in the possible list', () => {
    expect(resultWords(['tea'], ['teas', 'tea'])).toEqual([
      { word: 'teas', found: true },
      { word: 'tea', found: true },
    ]);
  });
});

describe('possibleWords with a longer minimum', () => {
  it('drops shorter words', () => {
    const dictionary = new Set(['tea', 'tear', 'cheat']);
    expect(possibleWords('teacher', dictionary, 4)).toEqual(['cheat', 'tear']);
  });
});

describe('totalWords', () => {
  it('counts the list plus found words that are not in it', () => {
    expect(totalWords(['tea', 'ear'], ['tea'])).toBe(2);
    expect(totalWords(['tea', 'ear'], ['tea', 'zzz'])).toBe(3);
  });
});
