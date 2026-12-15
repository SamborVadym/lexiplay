import {
  accuracyPercent,
  computeStats,
  MIN_ELAPSED_MS,
  wordsPerMinute,
} from '../../../../src/games/typing-speed-test/utils/stats';

describe('stats', () => {
  it('computes words per minute from 5-character words', () => {
    expect(wordsPerMinute(250, 60_000)).toBe(50);
    expect(wordsPerMinute(50, 30_000)).toBe(20);
    expect(wordsPerMinute(0, 0)).toBe(0);
  });

  it('treats the first second as a full second', () => {
    expect(wordsPerMinute(5, 100)).toBe(wordsPerMinute(5, MIN_ELAPSED_MS));
  });

  it('computes accuracy from keystrokes', () => {
    expect(accuracyPercent(0, 0)).toBe(100);
    expect(accuracyPercent(10, 1)).toBe(90);
    expect(accuracyPercent(3, 1)).toBe(67);
  });

  it('combines everything', () => {
    const target = 'hello world';
    const stats = computeStats(target, { typed: 'hellx worl', keystrokes: 12, mistakes: 3, hasError: false, errorIndexes: [4] }, 6000);

    expect(stats).toEqual({
      wpm: 18,
      rawWpm: 20,
      accuracy: 75,
      correctChars: 9,
      mistakes: 3,
      elapsedMs: 6000,
    });
  });
});
