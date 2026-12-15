import { MIN_WORD_LENGTH } from './config';
import type { ResultWord } from '../types/game';
import { canBuild } from './letters';

/** Longest first, then alphabetical. */
const byLengthThenAlphabet = (a: string, b: string): number => b.length - a.length || a.localeCompare(b);

/** Every dictionary word the player can score with this big word (same rules as validateWord). */
export const possibleWords = (
  bigWord: string,
  dictionary: ReadonlySet<string>,
  minLength = MIN_WORD_LENGTH,
): string[] => {
  if (bigWord === '') return [];
  return [...dictionary]
    .filter((word) => word.length >= minLength && word !== bigWord && canBuild(word, bigWord))
    .sort(byLengthThenAlphabet);
};

/** How many words there are to find: the list's words plus any extra word the player had confirmed online. */
export const totalWords = (possible: readonly string[], found: readonly string[]): number =>
  new Set([...possible, ...found]).size;

/** All possible words plus any extra word the player found (for example one confirmed online), marked found or missed. */
export const resultWords = (possible: readonly string[], found: readonly string[]): ResultWord[] => {
  const foundSet = new Set(found);
  const all = new Set([...possible, ...found]);
  return [...all].sort(byLengthThenAlphabet).map((word) => ({ word, found: foundSet.has(word) }));
};
