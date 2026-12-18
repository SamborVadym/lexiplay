import type { SupabaseClient } from '@supabase/supabase-js';
import { FALLBACK_SENTENCES } from '../data/fallbackSentences';
import type { BankSentence, CheckReply, Puzzle, SentenceLevel } from '../types/sentences';
import { pickSentences } from '../utils/builder';
import { SENTENCE_LEVELS } from '../utils/levels';

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const count = (value: unknown): number | null => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null);
const words = (value: unknown): string[] | null => (Array.isArray(value) && value.length > 0 && value.every(isText) ? value : null);

/** A sentence from the server (shuffled, no order), or null when it is not a usable one (so a bad row never breaks the game). */
export const fromRow = (row: unknown): Puzzle | null => {
  if (!isRecord(row)) return null;
  const { id, topic, level, ending } = row;
  const tiles = words(row['tiles']);
  const translationUk = row['translation_uk'];
  if (!isText(id) || !isText(topic) || !SENTENCE_LEVELS.includes(level as SentenceLevel) || !tiles || tiles.length < 3) return null;
  if (typeof ending !== 'string' || !['.', '?', '!'].includes(ending) || !isText(translationUk)) return null;
  return { id, topic, level: level as SentenceLevel, tiles, ending, translationUk };
};

/** The server's reply to a check; null when it isn't one. */
export const parseReply = (raw: unknown): CheckReply | null => {
  if (!isRecord(raw) || typeof raw['correct'] !== 'boolean' || typeof raw['done'] !== 'boolean') return null;
  const streak = count(raw['streak']);
  const best = count(raw['best']);
  const answer = words(raw['answer']);
  if (streak === null || best === null || (raw['done'] && !answer)) return null;
  return { correct: raw['correct'], done: raw['done'], answer: raw['done'] ? answer : null, streak, best };
};

const call = async (client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<unknown> => {
  try {
    const { data, error } = await client.rpc(name, args);
    return error ? null : data;
  } catch {
    return null;
  }
};

/** Starts a run on the server (ending the player's earlier one); a practice run serves their tricky sentences. Null when it can't. */
export const startRun = async (client: SupabaseClient, practice: boolean): Promise<string | null> => {
  const id = await call(client, 'start_sentence_run', { p_practice: practice });
  return isText(id) ? id : null;
};

/** The run's next sentences for a level, shuffled; null when the server gives none. */
export const nextSentences = async (client: SupabaseClient, run: string, level: SentenceLevel, total: number): Promise<Puzzle[] | null> => {
  const data = await call(client, 'next_sentences', { p_run: run, p_level: level, p_count: total });
  if (!Array.isArray(data)) return null;
  const puzzles = data.map(fromRow).filter((puzzle): puzzle is Puzzle => puzzle !== null);
  return puzzles.length > 0 && puzzles.length === data.length ? puzzles : null;
};

/** Checks an order on the server; null when it couldn't be checked. */
export const checkOrder = async (client: SupabaseClient, run: string, sentence: string, order: readonly string[], ms: number): Promise<CheckReply | null> =>
  parseReply(await call(client, 'answer_sentence', { p_run: run, p_sentence: sentence, p_words: order, p_ms: Math.round(ms) }));

/** Ends the run when the player leaves; never fails. */
export const endRun = async (client: SupabaseClient, run: string): Promise<void> => {
  await call(client, 'end_sentence_run', { p_run: run });
};

/** A set from the bundled sentences, for playing without the server. */
export const localSentences = (level: SentenceLevel, total: number, random: () => number): BankSentence[] => pickSentences(FALLBACK_SENTENCES, level, total, random);
