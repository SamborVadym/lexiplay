import { readScores, recordScore, scopeKey } from '../../../../src/games/word-builder/utils/scores';

describe('scores', () => {
  it('builds a scope from the rules', () => {
    expect(scopeKey(3, 4)).toBe('3m-min4');
  });

  it('starts empty', () => {
    expect(readScores('3m-min3')).toEqual({ overall: 0, words: {} });
  });

  it('records a first score as a new best', () => {
    const update = recordScore('s', 'teacher', 12);
    expect(update.isNewBest).toBe(true);
    expect(update.current).toEqual({ overall: 12, words: { teacher: 12 } });
  });

  it('keeps the better score per word and overall', () => {
    recordScore('s', 'teacher', 12);
    const worse = recordScore('s', 'teacher', 5);
    expect(worse.isNewBest).toBe(false);
    expect(worse.current).toEqual({ overall: 12, words: { teacher: 12 } });
    const other = recordScore('s', 'chapter', 20);
    expect(other.current).toEqual({ overall: 20, words: { teacher: 12, chapter: 20 } });
  });

  it('keeps scopes apart', () => {
    recordScore('a', 'teacher', 9);
    expect(readScores('b')).toEqual({ overall: 0, words: {} });
  });

  it('ignores corrupt storage and survives storage that throws', () => {
    sessionStorage.setItem('word-builder:best-scores', '{oops');
    expect(readScores('s')).toEqual({ overall: 0, words: {} });
    sessionStorage.setItem('word-builder:best-scores', JSON.stringify({ s: { overall: 'x', words: { a: 'b', c: 2 } }, t: 5 }));
    expect(readScores('s')).toEqual({ overall: 0, words: { c: 2 } });
    expect(readScores('t')).toEqual({ overall: 0, words: {} });
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    } as unknown as Storage;
    expect(recordScore('s', 'w', 3, broken).isNewBest).toBe(true);
  });

  it('starts over when the stored value is not an object', () => {
    sessionStorage.setItem('word-builder:best-scores', '[]');
    expect(recordScore('s', 'w', 3).current.overall).toBe(3);
  });
});
