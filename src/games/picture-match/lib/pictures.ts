import type { SupabaseClient } from '@supabase/supabase-js';
import type { Picture, PictureGroup, TapReply } from '../types/picture';
import { ROUND_LENGTH } from '../utils/round';

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** A picture from the server, or null when it isn't a usable one. */
export const fromRow = (row: unknown): Picture | null => {
  if (!isRecord(row)) return null;
  const { id, emoji, options } = row;
  if (typeof id !== 'number' || !Number.isInteger(id) || !isText(emoji)) return null;
  if (!Array.isArray(options) || options.length !== 3 || !options.every(isText) || new Set(options).size !== 3) return null;
  return { id, emoji, options };
};

/** The server's reply to a tap; null when it isn't one. */
export const parseReply = (raw: unknown): TapReply | null => {
  if (!isRecord(raw) || typeof raw['correct'] !== 'boolean') return null;
  if (!raw['correct']) return { correct: false };
  const { word, uk } = raw;
  const firstTry = raw['first_try'];
  if (!isText(word) || !isText(uk) || typeof firstTry !== 'boolean') return null;
  return { correct: true, word, uk, firstTry };
};

const call = async (client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<unknown> => {
  try {
    const { data, error } = await client.rpc(name, args);
    return error ? null : data;
  } catch {
    return null;
  }
};

/** Starts a round of ten pictures on the server (ending the player's earlier one); null when it can't. */
export const startRun = async (client: SupabaseClient, group: PictureGroup): Promise<{ run: string; pictures: Picture[] } | null> => {
  const data = await call(client, 'start_picture_run', { p_category: group === 'all' ? null : group });
  if (!isRecord(data) || !isText(data['run']) || !Array.isArray(data['pictures'])) return null;
  const pictures = data['pictures'].map(fromRow).filter((picture): picture is Picture => picture !== null);
  return pictures.length === ROUND_LENGTH ? { run: data['run'], pictures } : null;
};

/** Checks a tap on the server; null when it couldn't be checked. */
export const answerPicture = async (client: SupabaseClient, run: string, picture: number, word: string): Promise<TapReply | null> =>
  parseReply(await call(client, 'answer_picture', { p_run: run, p_picture: picture, p_answer: word }));

/** Ends a round the player leaves; never fails. */
export const endRun = async (client: SupabaseClient, run: string): Promise<void> => {
  await call(client, 'end_picture_run', { p_run: run });
};
