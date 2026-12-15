import type { LetterCounts } from '../types/letters';

export const countLetters = (word: string): LetterCounts => {
  const counts: Record<string, number> = {};
  for (const letter of word) {
    counts[letter] = (counts[letter] ?? 0) + 1;
  }
  return counts;
};

/** True when `word` only uses letters of `source`, each no more often than it occurs there. */
export const canBuild = (word: string, source: string): boolean => {
  const available = countLetters(source);
  return Object.entries(countLetters(word)).every(([letter, n]) => (available[letter] ?? 0) >= n);
};

/**
 * For each letter of `source`, whether `input` currently uses that tile. Tiles the player tapped (`picked`, by index) are
 * marked first, as long as the input still holds their letter; the rest of the input fills tiles left to right.
 */
export const usedTiles = (source: string, input: string, picked: readonly number[] = []): boolean[] => {
  const remaining: Record<string, number> = { ...countLetters(input) };
  const used = [...source].map(() => false);
  const take = (index: number) => {
    const letter = source[index] ?? '';
    const left = remaining[letter] ?? 0;
    if (used[index] || left === 0) return;
    remaining[letter] = left - 1;
    used[index] = true;
  };
  for (const index of picked) take(index);
  for (let index = 0; index < source.length; index += 1) take(index);
  return used;
};

/** Adds the letter of tile `index` to the input, unless that tile is already in use. */
export const tapTile = (
  source: string,
  input: string,
  picked: readonly number[],
  index: number,
): { input: string; picked: number[] } | null => {
  const letter = source[index];
  if (letter === undefined || usedTiles(source, input, picked)[index]) return null;
  return { input: input + letter, picked: [...picked, index] };
};

/** Keeps only the tapped tiles the input still uses (after a key press or a backspace removed letters). */
export const keepPicked = (source: string, input: string, picked: readonly number[]): number[] => {
  const used = usedTiles(source, input, picked);
  return picked.filter((index) => used[index]);
};

export const sanitizeInput = (value: string): string => value.toLowerCase().replace(/[^a-z]/g, '');
