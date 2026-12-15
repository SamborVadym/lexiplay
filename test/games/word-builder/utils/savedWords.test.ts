import { readSavedWords, removeWord, savedWordsStorage, toggleWord, writeSavedWords } from '../../../../src/games/word-builder/utils/savedWords';

const broken = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('full');
  },
} as unknown as Storage;

describe('savedWords', () => {
  beforeEach(() => sessionStorage.clear());

  it('lives in sessionStorage for now', () => {
    expect(savedWordsStorage()).toBe(window.sessionStorage);
  });

  it('saves and reads the list', () => {
    expect(readSavedWords()).toEqual([]);
    writeSavedWords(['tea', 'ear']);
    expect(readSavedWords()).toEqual(['tea', 'ear']);
  });

  it('ignores anything that is not a list of strings', () => {
    sessionStorage.setItem('word-builder:saved-words', '{"a":1}');
    expect(readSavedWords()).toEqual([]);
    sessionStorage.setItem('word-builder:saved-words', '["tea",3,null,"ear"]');
    expect(readSavedWords()).toEqual(['tea', 'ear']);
    sessionStorage.setItem('word-builder:saved-words', '{oops');
    expect(readSavedWords()).toEqual([]);
  });

  it('never throws when storage is blocked or full', () => {
    expect(readSavedWords(broken)).toEqual([]);
    expect(() => writeSavedWords(['tea'], broken)).not.toThrow();
  });

  it('adds a new word on top and takes a saved one out', () => {
    expect(toggleWord(['tea'], 'ear')).toEqual(['ear', 'tea']);
    expect(toggleWord(['ear', 'tea'], 'ear')).toEqual(['tea']);
  });

  it('removes a word', () => {
    expect(removeWord(['ear', 'tea'], 'tea')).toEqual(['ear']);
    expect(removeWord(['ear'], 'zzz')).toEqual(['ear']);
  });
});
