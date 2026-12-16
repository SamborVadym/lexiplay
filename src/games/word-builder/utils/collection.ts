import type { CollectedWord, Collection, CollectionFilter, CollectorLevel, Rarity } from '../types/collection';

/** Collector levels: reached at this many words. */
export const COLLECTOR_LEVELS: readonly number[] = [50, 150, 400, 1000, 2500];

/** The word lengths the filter offers; the last one means "this many letters or more". */
export const COLLECTION_LENGTHS: readonly number[] = [3, 4, 5, 6, 7];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);

const parseWord = (raw: unknown): CollectedWord | null => {
  if (!isRecord(raw) || typeof raw['word'] !== 'string' || typeof raw['first'] !== 'string') return null;
  const times = num(raw['times']);
  const players = num(raw['players']);
  if (times === null || players === null) return null;
  return {
    word: raw['word'],
    firstFoundAt: raw['first'],
    timesFound: times,
    players,
    translation: typeof raw['uk'] === 'string' ? raw['uk'] : null,
  };
};

/** The database's `my_collection` reply; null when it isn't one. */
export const parseCollection = (raw: unknown): Collection | null => {
  if (!isRecord(raw) || !Array.isArray(raw['words'])) return null;
  const collectors = num(raw['collectors']);
  if (collectors === null) return null;
  return { collectors, words: raw['words'].map(parseWord).filter((word): word is CollectedWord => word !== null) };
};

/** Rarity by the share of collectors who have the word: half or more common, a fifth uncommon, a twentieth rare. */
export const rarityOf = (players: number, collectors: number): Rarity => {
  const share = collectors > 0 ? players / collectors : 1;
  if (share >= 0.5) return 'common';
  if (share >= 0.2) return 'uncommon';
  if (share >= 0.05) return 'rare';
  return 'epic';
};

export const collectorLevel = (count: number): CollectorLevel => {
  const level = COLLECTOR_LEVELS.filter((needed) => count >= needed).length;
  const next = COLLECTOR_LEVELS[level] ?? null;
  const previous = level === 0 ? 0 : (COLLECTOR_LEVELS[level - 1] ?? 0);
  return { level, count, next, progress: next === null ? 1 : (count - previous) / (next - previous) };
};

const lengthFits = (word: string, length: number | null): boolean => {
  if (length === null) return true;
  const longest = COLLECTION_LENGTHS[COLLECTION_LENGTHS.length - 1];
  return length === longest ? word.length >= length : word.length === length;
};

/** The words the Collection tab shows, in its order: newest, rarest (then newest) or A to Z. */
export const filterCollection = (words: readonly CollectedWord[], { query, length, sort }: CollectionFilter): CollectedWord[] => {
  const needle = query.trim().toLowerCase();
  const shown = words.filter((item) => item.word.includes(needle) && lengthFits(item.word, length));
  const newest = (a: CollectedWord, b: CollectedWord) => b.firstFoundAt.localeCompare(a.firstFoundAt) || a.word.localeCompare(b.word);
  if (sort === 'az') return shown.sort((a, b) => a.word.localeCompare(b.word));
  if (sort === 'rarest') return shown.sort((a, b) => a.players - b.players || newest(a, b));
  return shown.sort(newest);
};

/** How many of a round's words are not in the collection yet. */
export const newWordCount = (found: readonly string[], known: ReadonlySet<string>): number =>
  new Set(found.filter((word) => !known.has(word))).size;
