import type { TestMode } from './settings';

/** The speed numbers every result, stats block and certificate shows. */
export interface SpeedScore {
  /** Words per minute, counting only correct characters (5 characters = 1 word). */
  wpm: number;
  /** Words per minute, counting every typed character. */
  rawWpm: number;
  /** Share of keystrokes that were right, in percent. */
  accuracy: number;
}

export interface TestStats extends SpeedScore {
  correctChars: number;
  /** Wrong key presses, including ones fixed later (with stop on error, the only kind). */
  mistakes: number;
  elapsedMs: number;
}

/** One finished test as saved in the history. */
export interface TestResult extends SpeedScore, TestMode {
  finishedAt: number;
}
