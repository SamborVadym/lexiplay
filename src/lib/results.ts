import type { SupabaseClient } from '@supabase/supabase-js';
import type { PendingResult, TypingTestRecord, WordBuilderRound } from '../types/results';
import { fromRoundRow, fromTestRow, toRoundRow, toTestRow } from '../utils/resultRows';

const TABLES = { 'word-builder': 'word_builder_rounds', 'typing-test': 'typing_tests' } as const;

/** What the database said to a result: saved, refused for good (it can never be accepted), or not reached / not now. */
export type SaveOutcome = 'saved' | 'refused' | 'offline';

/** Errors that only mean "refused": a check or limit of the database (P0001, 22xxx, 23xxx, 54000). Anything else may pass later. */
const REFUSED = /^(P0001|22\w{3}|23\w{3}|54000)$/;

const upsert = async (client: SupabaseClient, items: readonly PendingResult[], deferred: boolean): Promise<SaveOutcome> => {
  const rounds = items.flatMap((item) => (item.kind === 'word-builder' ? [toRoundRow(item.result, deferred)] : []));
  const tests = items.flatMap((item) => (item.kind === 'typing-test' ? [toTestRow(item.result, deferred)] : []));
  const writes: ReadonlyArray<readonly [string, Record<string, unknown>[]]> = [
    [TABLES['word-builder'], rounds],
    [TABLES['typing-test'], tests],
  ];
  try {
    for (const [table, rows] of writes) {
      if (rows.length === 0) continue;
      const { error } = await client.from(table).upsert(rows, { onConflict: 'user_id,client_id', ignoreDuplicates: true });
      if (error) return REFUSED.test(String((error as { code?: unknown }).code ?? '')) ? 'refused' : 'offline';
    }
    return 'saved';
  } catch {
    return 'offline';
  }
};

/**
 * Adds results to the signed-in person's account. A result already there (same client id) is skipped, so a retry is
 * safe. Reports whether it worked; the database refuses implausible values and results sent faster than they can be
 * played.
 */
export const saveResults = async (client: SupabaseClient, items: readonly PendingResult[], deferred: boolean): Promise<boolean> =>
  (await upsert(client, items, deferred)) === 'saved';

/** One result on its own, so a refusal can be told apart from a missing connection (the batch above says only "no"). */
export const saveResult = (client: SupabaseClient, item: PendingResult, deferred: boolean): Promise<SaveOutcome> =>
  upsert(client, [item], deferred);

/** The signed-in person's latest rounds, newest first (Row Level Security returns only their own). */
export const fetchRounds = async (client: SupabaseClient, limit = 500): Promise<WordBuilderRound[] | null> => {
  try {
    const { data, error } = await client.from(TABLES['word-builder']).select('*').order('played_at', { ascending: false }).limit(limit);
    if (error || !Array.isArray(data)) return null;
    return data.map(fromRoundRow).filter((round): round is WordBuilderRound => round !== null);
  } catch {
    return null;
  }
};

/** The signed-in person's latest typing tests, newest first. */
export const fetchTests = async (client: SupabaseClient, limit = 500): Promise<TypingTestRecord[] | null> => {
  try {
    const { data, error } = await client.from(TABLES['typing-test']).select('*').order('played_at', { ascending: false }).limit(limit);
    if (error || !Array.isArray(data)) return null;
    return data.map(fromTestRow).filter((test): test is TypingTestRecord => test !== null);
  } catch {
    return null;
  }
};
