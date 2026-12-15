import type { TypingTestRecord } from '../../../types/results';
import type { TestResult } from '../types/results';
import { isTestResult } from './history';

const round1 = (value: number): number => Math.round(value * 10) / 10;
const clamp = (value: number, max: number): number => Math.min(Math.max(round1(value), 0), max);

/** A finished test as the account keeps it, within the database's limits (raw speed is never below the net speed). */
export const toTestRecord = (
  result: TestResult,
  extras: { clientId: string; stopOnError: boolean; mistakes: number },
): TypingTestRecord => {
  const rawWpm = clamp(result.rawWpm, 300);
  return {
    clientId: extras.clientId,
    playedAt: new Date(result.finishedAt).toISOString(),
    durationS: result.duration,
    variant: result.variant,
    stopOnError: extras.stopOnError,
    wpm: Math.min(clamp(result.wpm, 250), rawWpm),
    rawWpm,
    accuracy: clamp(result.accuracy, 100),
    mistakes: Math.min(Math.max(Math.round(extras.mistakes), 0), 5000),
  };
};

/** The account's tests as the game's results, newest first; anything the game can't show is left out. */
export const historyFromTests = (tests: readonly TypingTestRecord[]): TestResult[] =>
  tests
    .map((test) => ({
      wpm: test.wpm,
      rawWpm: test.rawWpm,
      accuracy: test.accuracy,
      duration: test.durationS,
      variant: test.variant,
      finishedAt: Date.parse(test.playedAt),
    }))
    .filter(isTestResult);
