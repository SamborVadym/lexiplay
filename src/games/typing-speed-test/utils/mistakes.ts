import { createRandom, shuffle } from './random';
import { splitIntoWords } from './text';
import type { MissedKey, MissedWord } from '../types/mistakes';

/** How many missed keys the results show. */
export const MISSED_KEYS_LIMIT = 6;
/** A practice text is at least this long, so it lasts for a whole test. */
export const PRACTICE_MIN_LENGTH = 600;

export const keyLabel = (char: string): string => (char === ' ' ? 'space' : char);

/** Words that had a mistake, in the order they appear in the text, without repeats. */
export const missedWords = (text: string, errorIndexes: readonly number[]): MissedWord[] => {
  const counts = new Map<string, number>();

  for (const { start, text: chunk } of splitIntoWords(text)) {
    const word = chunk.trim();
    const end = start + chunk.length;
    const errors = errorIndexes.filter((index) => index >= start && index < end).length;

    if (word !== '' && errors > 0) {
      counts.set(word, (counts.get(word) ?? 0) + errors);
    }
  }

  return [...counts].map(([word, count]) => ({ word, count }));
};

/** The letters that should have been typed where mistakes happened, most missed first. */
export const missedKeys = (
  text: string,
  errorIndexes: readonly number[],
  limit = MISSED_KEYS_LIMIT,
): MissedKey[] => {
  const counts = new Map<string, number>();

  for (const index of errorIndexes) {
    const char = text[index];

    if (char !== undefined) {
      const key = keyLabel(char.toLowerCase());
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  return [...counts]
    .map(([key, count]) => ({ key, count }))
    .sort((first, second) => second.count - first.count || first.key.localeCompare(second.key))
    .slice(0, limit);
};

/** A text made of the given words in random order, repeated until it is long enough. */
export const buildPracticeText = (words: readonly string[], seed: number): string => {
  if (words.length === 0) {
    return '';
  }

  const random = createRandom(seed);
  const result: string[] = [];
  let length = 0;

  while (length < PRACTICE_MIN_LENGTH) {
    for (const word of shuffle(words, random)) {
      result.push(word);
      length += word.length + 1;
    }
  }

  return result.join(' ');
};
