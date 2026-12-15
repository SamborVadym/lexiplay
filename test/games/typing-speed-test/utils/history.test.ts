import {
  addResult,
  getBestResult,
  HISTORY_LIMIT,
  isHistory,
  isNewBest,
  isTestResult,
} from '../../../../src/games/typing-speed-test/utils/history';
import { makeResult } from '../test-utils/fixtures';

describe('history', () => {
  it('validates results', () => {
    expect(isTestResult(makeResult())).toBe(true);
    expect(isTestResult({ ...makeResult(), wpm: '5' })).toBe(false);
    expect(isTestResult({ ...makeResult(), rawWpm: Number.NaN })).toBe(false);
    expect(isTestResult({ ...makeResult(), accuracy: null })).toBe(false);
    expect(isTestResult({ ...makeResult(), finishedAt: undefined })).toBe(false);
    expect(isTestResult({ ...makeResult(), duration: 15 })).toBe(false);
    expect(isTestResult({ ...makeResult(), variant: 'x' })).toBe(false);
    expect(isTestResult(null)).toBe(false);
    expect(isHistory([makeResult()])).toBe(true);
    expect(isHistory({})).toBe(false);
  });

  it('keeps the latest results first', () => {
    let history = [makeResult({ finishedAt: 0 })];

    for (let index = 1; index <= HISTORY_LIMIT; index += 1) {
      history = addResult(history, makeResult({ finishedAt: index }));
    }

    expect(history).toHaveLength(HISTORY_LIMIT);
    expect(history[0]?.finishedAt).toBe(HISTORY_LIMIT);
  });

  it('finds the best result, using accuracy on a tie', () => {
    const slow = makeResult({ wpm: 40 });
    const fast = makeResult({ wpm: 60, accuracy: 90 });
    const fastAccurate = makeResult({ wpm: 60, accuracy: 98 });

    expect(getBestResult([])).toBeNull();
    expect(getBestResult([slow, fast, fastAccurate])).toBe(fastAccurate);
    expect(getBestResult([fastAccurate, fast])).toBe(fastAccurate);
  });

  it('tells when the latest result is a new best', () => {
    expect(isNewBest([makeResult()])).toBe(false);
    expect(isNewBest([makeResult({ wpm: 70 }), makeResult()])).toBe(true);
    expect(isNewBest([makeResult({ wpm: 10 }), makeResult()])).toBe(false);
  });
});
