import type { WordBuilderRound } from '../../../types/results';
import type { CheckedReply, CheckedResult, CheckedStart } from '../types/checked';
import type { ValidationError } from '../types/game';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const words = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []);
const text = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null);

/** The database's reply to starting a checked round; null when it isn't one. */
export const parseCheckedStart = (raw: unknown): CheckedStart | null => {
  if (!isRecord(raw)) return null;
  const session = text(raw['session']);
  const bigWord = text(raw['big_word']);
  const possible = num(raw['possible']);
  const minutes = num(raw['minutes']);
  const minLength = num(raw['min_length']);
  const secondsLeft = num(raw['seconds_left']);
  if (!session || !bigWord || possible === null || minutes === null || minLength === null || secondsLeft === null) return null;
  return {
    session,
    bigWord,
    possible,
    minutes,
    minLength,
    secondsLeft,
    found: words(raw['found']),
    day: text(raw['day']),
    number: num(raw['number']),
    counted: raw['counted'] === true,
  };
};

/** The database's reply to finishing a checked round; null when it isn't one. */
export const parseCheckedResult = (raw: unknown): CheckedResult | null => {
  if (!isRecord(raw) || !Array.isArray(raw['answers'])) return null;
  const session = text(raw['session']);
  if (!session) return null;
  const translations: Record<string, string> = {};
  const answers = raw['answers'].flatMap((answer) => {
    if (!isRecord(answer) || typeof answer['word'] !== 'string') return [];
    if (typeof answer['uk'] === 'string') translations[answer['word']] = answer['uk'];
    return [answer['word']];
  });
  return {
    session,
    found: words(raw['found']),
    answers,
    translations,
    day: text(raw['day']),
    number: num(raw['number']),
    counted: raw['counted'] === true,
  };
};

const REPLIES: readonly CheckedReply[] = ['ok', 'duplicate', 'short', 'not_word', 'too_fast', 'time_up'];

export const parseCheckedReply = (raw: unknown): CheckedReply => REPLIES.find((reply) => reply === raw) ?? 'failed';

/** What the player is told about a word the database didn't take (null: nothing to say, e.g. time is up). */
export const checkedError = (reply: Exclude<CheckedReply, 'ok'>): ValidationError | null => {
  switch (reply) {
    case 'duplicate':
      return 'duplicate';
    case 'short':
      return 'too-short';
    case 'not_word':
      return 'not-a-word';
    case 'time_up':
      return null;
    default:
      return 'check-failed';
  }
};

/** The round the database wrote for a checked round, as the account keeps it (to show in stats at once). */
export const roundFromChecked = (
  result: CheckedResult,
  round: { bigWord: string; minutes: number; minLength: number },
  now: Date = new Date(),
): WordBuilderRound => {
  const found = new Set(result.found);
  return {
    clientId: result.session,
    playedAt: now.toISOString(),
    durationMinutes: round.minutes,
    minWordLength: round.minLength,
    bigWord: round.bigWord,
    dailyDate: result.counted ? result.day : null,
    foundWords: [...result.found],
    missedCount: result.answers.filter((word) => !found.has(word)).length,
  };
};
