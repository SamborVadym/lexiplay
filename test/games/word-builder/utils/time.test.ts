import { formatTime, secondsLeft } from '../../../../src/games/word-builder/utils/time';

describe('secondsLeft', () => {
  it('rounds up and never goes below zero', () => {
    expect(secondsLeft(10_000, 0)).toBe(10);
    expect(secondsLeft(10_000, 9_001)).toBe(1);
    expect(secondsLeft(10_000, 20_000)).toBe(0);
  });
});

describe('formatTime', () => {
  it('formats m:ss', () => {
    expect(formatTime(180)).toBe('3:00');
    expect(formatTime(65)).toBe('1:05');
    expect(formatTime(0)).toBe('0:00');
  });
});
