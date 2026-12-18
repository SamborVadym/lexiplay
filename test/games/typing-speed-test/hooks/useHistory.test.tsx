import type { SupabaseClient } from '@supabase/supabase-js';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useHistory } from '../../../../src/games/typing-speed-test/hooks/useHistory';
import { historyFromTests, toTestRecord } from '../../../../src/games/typing-speed-test/utils/accountHistory';
import { HISTORY_KEY } from '../../../../src/games/typing-speed-test/utils/history';
import { SupabaseContext } from '../../../../src/hooks/useSupabase';
import { useAppStore } from '../../../../src/store/appStore';
import { readPending } from '../../../../src/utils/pendingResults';
import { fakeSupabase } from '../../../mocks/fakeSupabase';
import { TEST } from '../../../mocks/results';
import { makeResult } from '../test-utils/fixtures';

const EXTRAS = { stopOnError: false, mistakes: 3 };

describe('useHistory', () => {
  it('records results and tracks the best one, keeping them until sign-in', async () => {
    const { result } = renderHook(() => useHistory());
    expect(result.current.history).toEqual([]);
    expect(result.current.best).toBeNull();

    act(() => result.current.record(makeResult({ wpm: 40 }), EXTRAS));
    act(() => result.current.record(makeResult({ wpm: 60 }), EXTRAS));

    expect(result.current.history.map(({ wpm }) => wpm)).toEqual([60, 40]);
    expect(result.current.best?.wpm).toBe(60);
    expect(result.current.isNewBest).toBe(true);
    expect(JSON.parse(sessionStorage.getItem(HISTORY_KEY) ?? '[]')).toHaveLength(2);
    await waitFor(() => expect(readPending()).toHaveLength(2));
    expect(readPending()[0]).toMatchObject({ kind: 'typing-test', result: { wpm: 40, mistakes: 3, stopOnError: false } });
  });

  it('shows the account’s tests when signed in, and keeps a test without a checked run for later', async () => {
    const fake = fakeSupabase();
    act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'olena@example.com' }));
    act(() => useAppStore.getState().setTests([{ ...TEST, clientId: 'old', wpm: 70, rawWpm: 72 }]));
    const wrapper = ({ children }: { children: ReactNode }) => (
      <SupabaseContext value={fake.client as SupabaseClient}>{children}</SupabaseContext>
    );
    const { result } = renderHook(() => useHistory(), { wrapper });
    expect(result.current.best?.wpm).toBe(70);

    act(() => result.current.record(makeResult({ wpm: 50 }), EXTRAS));
    await waitFor(() => expect(readPending()).toHaveLength(1));
    // A live typing test is written only by the database, from a checked run: this one waits to be sent later.
    expect(fake.upserts).toEqual([]);
    expect(result.current.history.map(({ wpm }) => wpm)).toEqual([50, 70]);
    expect(result.current.best?.wpm).toBe(70);
    expect(result.current.isNewBest).toBe(false);
  });
});

describe('a checked run', () => {
  const END = { typed: 'The morning', keystrokes: 12 };
  const setup = (rpc: jest.Mock) => {
    const fake = fakeSupabase();
    act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'olena@example.com' }));
    act(() => useAppStore.getState().setTests([]));
    const client = { ...fake.client, rpc } as unknown as SupabaseClient;
    const wrapper = ({ children }: { children: ReactNode }) => <SupabaseContext value={client}>{children}</SupabaseContext>;
    return { fake, ...renderHook(() => useHistory(), { wrapper }) };
  };
  const checked = { client_id: 'run-1', played_at: '2026-12-18T10:00:00Z', duration_s: 60, variant: 'paragraphs', stop_on_error: true, wpm: 41, raw_wpm: 44, accuracy: 96, mistakes: 3 };

  it('shows the test at once, then the numbers the database worked out', async () => {
    const rpc = jest.fn(async () => ({ data: checked, error: null }));
    const { result, fake } = setup(rpc);

    act(() => result.current.record(makeResult({ wpm: 50 }), EXTRAS, { id: 'run-1', started: Promise.resolve(true), ...END }));
    expect(result.current.history.map(({ wpm }) => wpm)).toEqual([50]);
    await waitFor(() => expect(result.current.history.map(({ wpm }) => wpm)).toEqual([41]));
    expect(rpc).toHaveBeenCalledWith('finish_typing_run', { p_run: 'run-1', p_typed: 'The morning', p_keystrokes: 12, p_mistakes: 3 });
    expect(readPending()).toEqual([]);
    expect(fake.upserts).toEqual([]);
    expect(useAppStore.getState().resultsVersion).toBe(1);
  });

  it('keeps the test for later when the run never started', async () => {
    const rpc = jest.fn();
    const { result, fake } = setup(rpc);

    act(() => result.current.record(makeResult({ wpm: 50 }), EXTRAS, { id: 'run-1', started: Promise.resolve(false), ...END }));
    // Sent at once as "sent later" (the same name, so a test the database did store is never counted twice).
    await waitFor(() => expect(fake.upserts).toHaveLength(1));
    expect(fake.upserts[0]).toEqual({ table: 'typing_tests', rows: [expect.objectContaining({ client_id: 'run-1', deferred: true })] });
    expect(readPending()).toEqual([]);
    expect(rpc).not.toHaveBeenCalled();
    expect(result.current.history.map(({ wpm }) => wpm)).toEqual([50]);
    // The totals are read again, so the profile counts it now.
    await waitFor(() => expect(useAppStore.getState().resultsVersion).toBe(1));
  });

  it('keeps the test for later when the database refuses it', async () => {
    const rpc = jest.fn(async () => ({ data: null, error: { message: 'too fast' } }));
    const { result, fake } = setup(rpc);
    fake.from.mockImplementation((() => ({ upsert: async () => ({ error: { message: 'offline' } }) })) as never);

    act(() => result.current.record(makeResult({ wpm: 50 }), EXTRAS, { id: 'run-1', started: Promise.resolve(true), ...END }));
    // Offline too: it keeps waiting in the tab for the next sign-in or when the connection comes back.
    await waitFor(() => expect(readPending()).toHaveLength(1));
    expect(readPending()[0]?.result).toMatchObject({ clientId: 'run-1', wpm: 50 });
    expect(useAppStore.getState().resultsVersion).toBe(0);
  });

  it('records without a check when signed out, even if a run is passed', async () => {
    const rpc = jest.fn();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <SupabaseContext value={{ rpc } as unknown as SupabaseClient}>{children}</SupabaseContext>
    );
    const { result } = renderHook(() => useHistory(), { wrapper });

    act(() => result.current.record(makeResult(), EXTRAS, { id: 'run-1', started: Promise.resolve(true), ...END }));
    await waitFor(() => expect(readPending()).toHaveLength(1));
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe('tests in the account', () => {
  it('keeps a result within the database’s limits', () => {
    const record = toTestRecord(makeResult({ wpm: 61.26, rawWpm: 60, accuracy: 101, finishedAt: 0 }), {
      clientId: 'x',
      stopOnError: true,
      mistakes: -2,
    });
    expect(record).toMatchObject({ clientId: 'x', wpm: 60, rawWpm: 60, accuracy: 100, mistakes: 0, playedAt: '1970-01-01T00:00:00.000Z' });
    expect(toTestRecord(makeResult({ wpm: 999, rawWpm: 999 }), { clientId: 'y', stopOnError: false, mistakes: 9999 })).toMatchObject({
      wpm: 250,
      rawWpm: 300,
      mistakes: 5000,
    });
  });

  it('turns account tests back into results, leaving out what the game can’t show', () => {
    expect(historyFromTests([TEST, { ...TEST, durationS: 15 }])).toEqual([
      { wpm: 52.5, rawWpm: 55, accuracy: 97.4, duration: 60, variant: 'paragraphs', finishedAt: Date.parse(TEST.playedAt) },
    ]);
  });
});
