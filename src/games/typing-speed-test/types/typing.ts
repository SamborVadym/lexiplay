export interface TypingState {
  /** What the user has typed so far (never longer than the text). */
  typed: string;
  /** Every character typed, including ones later deleted. */
  keystrokes: number;
  /** Typed characters that did not match the text, including ones later fixed. */
  mistakes: number;
  /** With "stop on error": the last key was wrong, so the caret waits for the right one. */
  hasError: boolean;
  /** Positions where a wrong key was typed at least once, sorted. Fixed ones show as "corrected". */
  errorIndexes: readonly number[];
}

/** "corrected" is a right letter at a position that had a mistake before. */
export type CharState = 'correct' | 'corrected' | 'incorrect' | 'pending';
