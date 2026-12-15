import { countCorrectChars } from './typing';
import type { TypingState } from '../types/typing';
import type { TestStats } from '../types/results';

export const CHARS_PER_WORD = 5;
const MS_PER_MINUTE = 60_000;
/** The first second counts as a full second, so 3 quick letters don't show 200+ WPM. */
export const MIN_ELAPSED_MS = 1000;

export const wordsPerMinute = (chars: number, elapsedMs: number): number =>
  chars === 0
    ? 0
    : Math.round(chars / CHARS_PER_WORD / (Math.max(elapsedMs, MIN_ELAPSED_MS) / MS_PER_MINUTE));

export const accuracyPercent = (keystrokes: number, mistakes: number): number =>
  keystrokes === 0 ? 100 : Math.round(((keystrokes - mistakes) / keystrokes) * 100);

export const computeStats = (target: string, state: TypingState, elapsedMs: number): TestStats => {
  const correctChars = countCorrectChars(target, state.typed);

  return {
    wpm: wordsPerMinute(correctChars, elapsedMs),
    rawWpm: wordsPerMinute(state.typed.length, elapsedMs),
    accuracy: accuracyPercent(state.keystrokes, state.mistakes),
    correctChars,
    mistakes: state.mistakes,
    elapsedMs,
  };
};
