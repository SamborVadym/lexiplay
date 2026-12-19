import type { SentenceStats, SentenceTopicStats, TrickySentence } from '../types/sentenceStats';
import { dayKey } from './activity';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const count = (value: unknown): number | null => {
  const parsed = typeof value === 'string' ? Number(value) : value;
  return typeof parsed === 'number' && Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
};
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

const parseTopic = (raw: unknown): SentenceTopicStats | null => {
  if (!isRecord(raw) || !isText(raw['topic'])) return null;
  const answered = count(raw['answered']);
  const firstTry = count(raw['first_try']);
  return answered !== null && firstTry !== null ? { topic: raw['topic'], answered, firstTry } : null;
};

const parseTricky = (raw: unknown): TrickySentence | null => {
  if (!isRecord(raw) || !isText(raw['id']) || !isText(raw['sentence']) || !isText(raw['translation_uk'])) return null;
  const misses = count(raw['misses']);
  return misses === null ? null : { id: raw['id'], sentence: raw['sentence'], translationUk: raw['translation_uk'], misses };
};

const list = <T,>(raw: unknown, parse: (item: unknown) => T | null): T[] =>
  Array.isArray(raw) ? raw.map(parse).filter((item): item is T => item !== null) : [];

/** `my_sentence_stats()`'s answer; null when it isn't one. */
export const parseSentenceStats = (raw: unknown): SentenceStats | null => {
  if (!isRecord(raw)) return null;
  const answered = count(raw['answered']);
  const solved = count(raw['solved']);
  const firstTry = count(raw['first_try']);
  const best = count(raw['best']);
  if (answered === null || solved === null || firstTry === null || best === null) return null;
  return {
    answered,
    solved,
    firstTry,
    averageMs: count(raw['average_ms']),
    bestMs: count(raw['best_ms']),
    best,
    days: list(raw['days'], (day) => (typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null)),
    topics: list(raw['topics'], parseTopic),
    tricky: list(raw['tricky'], parseTricky),
  };
};

/** A share as a whole percentage; 0 out of none. */
export const percent = (part: number, whole: number): number => (whole === 0 ? 0 : Math.round((part / whole) * 100));

/** Days in a row with a sentence built, up to today; a streak that reached yesterday still counts until today ends. */
export const dayStreak = (days: readonly string[], now: Date): number => {
  const played = new Set(days);
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!played.has(dayKey(day))) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (played.has(dayKey(day))) {
    streak += 1;
    day.setDate(day.getDate() - 1);
  }
  return streak;
};

/** The topics, weakest first (lowest share right on the first try), so the weak spots come up top. */
export const weakestFirst = (topics: readonly SentenceTopicStats[]): SentenceTopicStats[] =>
  [...topics].sort((a, b) => percent(a.firstTry, a.answered) - percent(b.firstTry, b.answered) || a.topic.localeCompare(b.topic));

/** `present-perfect` → `Present perfect`. */
export const topicName = (topic: string): string => {
  const words = topic.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** 8400 → 8.4 (seconds, one decimal). */
export const seconds = (ms: number): number => Math.round(ms / 100) / 10;
