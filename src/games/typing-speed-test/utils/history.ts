import { isDuration } from './settings';
import { isTextVariant } from './text';
import type { TestResult } from '../types/results';

export const HISTORY_KEY = 'typing-speed-test:history';
export const HISTORY_LIMIT = 10;

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const isTestResult = (value: unknown): value is TestResult => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const { wpm, rawWpm, accuracy, duration, variant, finishedAt } = value as Record<string, unknown>;

  return (
    isNumber(wpm) &&
    isNumber(rawWpm) &&
    isNumber(accuracy) &&
    isNumber(finishedAt) &&
    isDuration(duration) &&
    isTextVariant(variant)
  );
};

export const isHistory = (value: unknown): value is TestResult[] =>
  Array.isArray(value) && value.every(isTestResult);

/** Adds a result to the front and keeps only the latest ones. */
export const addResult = (history: readonly TestResult[], result: TestResult): TestResult[] =>
  [result, ...history].slice(0, HISTORY_LIMIT);

/** The fastest result; on a tie, the more accurate one. */
export const getBestResult = (history: readonly TestResult[]): TestResult | null =>
  history.reduce<TestResult | null>(
    (best, result) =>
      best === null ||
      result.wpm > best.wpm ||
      (result.wpm === best.wpm && result.accuracy > best.accuracy)
        ? result
        : best,
    null,
  );

/** True when the latest result beats every earlier one. */
export const isNewBest = (history: readonly TestResult[]): boolean =>
  history.length > 1 && getBestResult(history) === history[0];
