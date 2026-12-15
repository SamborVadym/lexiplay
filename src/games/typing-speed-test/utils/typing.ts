import type { CharState, TypingState } from '../types/typing';

const NO_ERRORS: ReadonlySet<number> = new Set();

export const initialTypingState: TypingState = {
  typed: '',
  keystrokes: 0,
  mistakes: 0,
  hasError: false,
  errorIndexes: [],
};

/** Adds positions to a sorted list of positions, without duplicates. */
export const addIndexes = (indexes: readonly number[], added: readonly number[]): number[] =>
  added.length === 0 ? [...indexes] : [...new Set([...indexes, ...added])].sort((a, b) => a - b);

export const commonPrefixLength = (first: string, second: string): number => {
  let length = 0;

  while (length < first.length && length < second.length && first[length] === second[length]) {
    length += 1;
  }

  return length;
};

/**
 * With "stop on error": the new characters are keys pressed in order. A wrong key is counted
 * and skipped, so the caret waits; a right key moves on. Fast bursts such as "Txh" for "The"
 * keep the right keys typed after a wrong one.
 */
const applyKeysStoppingOnError = (
  state: TypingState,
  target: string,
  nextValue: string,
  keptLength: number,
): TypingState => {
  const keys = nextValue.slice(keptLength);
  const wrongIndexes: number[] = [];
  let position = keptLength;
  let hasError = false;

  for (const key of keys) {
    if (position >= target.length) {
      break;
    }

    if (key === target[position]) {
      position += 1;
      hasError = false;
    } else {
      wrongIndexes.push(position);
      hasError = true;
    }
  }

  return {
    typed: target.slice(0, position),
    keystrokes: state.keystrokes + keys.length,
    mistakes: state.mistakes + wrongIndexes.length,
    hasError,
    errorIndexes: addIndexes(state.errorIndexes, wrongIndexes),
  };
};

/**
 * Applies a new value of the input: counts the added characters and the ones that are wrong.
 * With stopOnError, wrong characters are not accepted and hasError is set.
 */
export const applyInput = (
  state: TypingState,
  target: string,
  nextValue: string,
  stopOnError = false,
): TypingState => {
  const keptLength = commonPrefixLength(state.typed, nextValue);

  if (stopOnError) {
    return applyKeysStoppingOnError(state, target, nextValue, keptLength);
  }

  const typed = nextValue.slice(0, target.length);
  const wrongIndexes: number[] = [];

  for (let index = keptLength; index < typed.length; index += 1) {
    if (typed[index] !== target[index]) {
      wrongIndexes.push(index);
    }
  }

  return {
    typed,
    keystrokes: state.keystrokes + Math.max(0, typed.length - keptLength),
    mistakes: state.mistakes + wrongIndexes.length,
    hasError: false,
    errorIndexes: addIndexes(state.errorIndexes, wrongIndexes),
  };
};

export const getCharState = (
  target: string,
  typed: string,
  index: number,
  hasError = false,
  errorIndexes: ReadonlySet<number> = NO_ERRORS,
): CharState => {
  if (hasError && index === typed.length) {
    return 'incorrect';
  }

  if (index >= typed.length) {
    return 'pending';
  }

  if (typed[index] !== target[index]) {
    return 'incorrect';
  }

  return errorIndexes.has(index) ? 'corrected' : 'correct';
};

export const countCorrectChars = (target: string, typed: string): number =>
  [...typed].filter((char, index) => char === target[index]).length;
