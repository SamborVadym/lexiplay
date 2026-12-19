import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchRounds, fetchTests, saveResult, saveResults } from '../../src/lib/results';
import { ROUND, TEST } from '../mocks/results';

/** A client whose tables answer with `answer`, recording what was sent. */
const fakeClient = (answer: { data?: unknown; error?: unknown } = {}) => {
  const sent: Array<{ table: string; rows: unknown; options: unknown }> = [];
  const query = { order: () => query, limit: async () => ({ data: answer.data ?? [], error: answer.error ?? null }) };
  const client = {
    from: (table: string) => ({
      upsert: async (rows: unknown, options: unknown) => {
        sent.push({ table, rows, options });
        return { error: answer.error ?? null };
      },
      select: () => query,
    }),
  } as unknown as SupabaseClient;
  return { client, sent };
};
const offline = { from: () => { throw new Error('offline'); } } as unknown as SupabaseClient;

describe('results in the account', () => {
  it('adds rounds and tests to their tables, skipping ones already there', async () => {
    const { client, sent } = fakeClient();
    const ok = await saveResults(client, [{ kind: 'word-builder', result: ROUND }, { kind: 'typing-test', result: TEST }], true);
    expect(ok).toBe(true);
    expect(sent.map(({ table }) => table)).toEqual(['word_builder_rounds', 'typing_tests']);
    expect(sent[0]?.rows).toEqual([expect.objectContaining({ client_id: 'c-1', deferred: true })]);
    expect(sent[0]?.options).toEqual({ onConflict: 'user_id,client_id', ignoreDuplicates: true });
  });

  it('writes only the tables that have something, and reports a refusal or no connection', async () => {
    const { client, sent } = fakeClient();
    expect(await saveResults(client, [{ kind: 'typing-test', result: TEST }], false)).toBe(true);
    expect(sent.map(({ table }) => table)).toEqual(['typing_tests']);
    expect(await saveResults(fakeClient({ error: { code: 'P0001' } }).client, [{ kind: 'typing-test', result: TEST }], false)).toBe(false);
    expect(await saveResults(offline, [{ kind: 'typing-test', result: TEST }], false)).toBe(false);
  });

  it('reads the latest rounds and tests back, or null when it cannot', async () => {
    const rounds = fakeClient({ data: [{ client_id: 'c-1', found_words: ['rot'] }, { nope: true }] });
    expect(await fetchRounds(rounds.client)).toEqual([expect.objectContaining({ clientId: 'c-1', foundWords: ['rot'] })]);
    const tests = fakeClient({ data: [{ client_id: 't-1', wpm: '50.0' }] });
    expect(await fetchTests(tests.client)).toEqual([expect.objectContaining({ clientId: 't-1', wpm: 50 })]);

    expect(await fetchRounds(fakeClient({ error: { message: 'no' } }).client)).toBeNull();
    expect(await fetchTests(fakeClient({ data: 'x' }).client)).toBeNull();
    expect(await fetchRounds(offline)).toBeNull();
    expect(await fetchTests(offline)).toBeNull();
  });

  it('tells a refusal of the database from a missing connection', async () => {
    const item = { kind: 'typing-test', result: TEST } as const;
    expect(await saveResult(fakeClient().client, item, true)).toBe('saved');
    expect(await saveResult(fakeClient({ error: { code: 'P0001' } }).client, item, true)).toBe('refused');
    expect(await saveResult(fakeClient({ error: { code: '23514' } }).client, item, true)).toBe('refused');
    expect(await saveResult(fakeClient({ error: { code: 'PGRST301' } }).client, item, true)).toBe('offline');
    expect(await saveResult(fakeClient({ error: { message: 'Failed to fetch' } }).client, item, true)).toBe('offline');
    expect(await saveResult(offline, item, true)).toBe('offline');
  });
});
