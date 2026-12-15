import { averageWords, EMPTY_STATS, readStats, recordGame } from '../../../../src/games/word-builder/utils/stats';

describe('stats', () => {
  it('starts empty', () => {
    expect(readStats()).toEqual(EMPTY_STATS);
  });

  it('adds each finished round', () => {
    expect(recordGame(10)).toEqual({ games: 1, totalWords: 10, best: 10 });
    expect(recordGame(5)).toEqual({ games: 2, totalWords: 15, best: 10 });
    expect(readStats()).toEqual({ games: 2, totalWords: 15, best: 10 });
    expect(JSON.parse(sessionStorage.getItem('word-builder:stats') as string)).toEqual({ games: 2, totalWords: 15, best: 10 });
  });

  it('works out the average to one decimal place', () => {
    expect(averageWords(EMPTY_STATS)).toBe(0);
    expect(averageWords({ games: 3, totalWords: 10, best: 6 })).toBe(3.3);
  });

  it('ignores corrupt storage and survives storage that throws', () => {
    sessionStorage.setItem('word-builder:stats', '{oops');
    expect(readStats()).toEqual(EMPTY_STATS);
    sessionStorage.setItem('word-builder:stats', '5');
    expect(readStats()).toEqual(EMPTY_STATS);
    sessionStorage.setItem('word-builder:stats', JSON.stringify({ games: 2, totalWords: 'x', best: -1 }));
    expect(readStats()).toEqual({ games: 2, totalWords: 0, best: 0 });
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    expect(recordGame(3, broken)).toEqual({ games: 1, totalWords: 3, best: 3 });
  });
});
