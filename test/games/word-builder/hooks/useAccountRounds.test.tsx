import type { SupabaseClient } from '@supabase/supabase-js';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useBestScores } from '../../../../src/games/word-builder/hooks/useBestScores';
import { useDailyStreak } from '../../../../src/games/word-builder/hooks/useDailyStreak';
import { useRecordRound } from '../../../../src/games/word-builder/hooks/useRecordRound';
import { useSavedWordsStore } from '../../../../src/games/word-builder/hooks/useSavedWords';
import { useStats } from '../../../../src/games/word-builder/hooks/useStats';
import { SupabaseContext } from '../../../../src/hooks/useSupabase';
import { useAppStore } from '../../../../src/store/appStore';
import { readPending } from '../../../../src/utils/pendingResults';
import { fakeSupabase } from '../../../mocks/fakeSupabase';
import { ROUND } from '../../../mocks/results';

const signIn = () => act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'olena@example.com' }));
const withClient =
  (client: unknown) =>
  ({ children }: { children: ReactNode }) => <SupabaseContext value={client as SupabaseClient}>{children}</SupabaseContext>;

const ARGS = {
  counted: false,
  bigWord: 'trouble',
  words: ['rot', 'tub'],
  possible: ['blue', 'rot', 'tub', 'bolt'],
  durationMinutes: 3,
  minWordLength: 3,
  dailyDate: '2026-12-15',
};

describe('Word Builder rounds in the account', () => {
  it('stores a counted round once, and a new one after the next round', async () => {
    const fake = fakeSupabase();
    signIn();
    act(() => useAppStore.getState().setRounds([]));
    const { result, rerender } = renderHook((props) => useRecordRound(props), { initialProps: ARGS, wrapper: withClient(fake.client) });
    expect(result.current).toBeNull();

    rerender({ ...ARGS, counted: true });
    await waitFor(() => expect(fake.upserts).toHaveLength(1));
    expect(fake.upserts[0]).toEqual({
      table: 'word_builder_rounds',
      rows: [
        expect.objectContaining({
          big_word: 'trouble',
          found_words: ['rot', 'tub'],
          missed_count: 2,
          daily_date: '2026-12-15',
          duration_minutes: 3,
          deferred: false,
        }),
      ],
    });
    expect(useAppStore.getState().rounds).toEqual([result.current]);

    rerender({ ...ARGS, counted: true, words: ['rot', 'tub', 'blue'] }); // the same round
    expect(fake.upserts).toHaveLength(1);
    rerender(ARGS);
    expect(result.current).toBeNull();
    rerender({ ...ARGS, counted: true });
    await waitFor(() => expect(fake.upserts).toHaveLength(2));
  });

  it('keeps the round in the browser when signed out', async () => {
    const { result } = renderHook(() => useRecordRound({ ...ARGS, counted: true }), { wrapper: withClient(null) });
    await waitFor(() => expect(readPending()).toHaveLength(1));
    expect(readPending()[0]).toEqual({ kind: 'word-builder', result: result.current });
  });

  it('shows stats, best scores and the streak from the account', () => {
    sessionStorage.setItem('word-builder:stats', JSON.stringify({ games: 9, totalWords: 90, best: 20 }));
    const now = () => new Date(2026, 11, 15, 12);
    const stats = renderHook(() => useStats({ finished: false, score: 0 }));
    const daily = renderHook(() => useDailyStreak({ finished: false, dailyDate: null, now }));
    expect(stats.result.current.games).toBe(9);

    const round = { ...ROUND, foundWords: ['rot', 'tub', 'blue'], dailyDate: '2026-12-15' };
    act(() => useAppStore.getState().setRounds([{ ...ROUND, clientId: 'old', dailyDate: '2026-12-14' }]));
    stats.rerender();
    expect(stats.result.current).toEqual({ games: 1, totalWords: 2, best: 2 });

    act(() => useAppStore.getState().addRound(round));
    act(() => useAppStore.getState().addRound(round)); // twice: counted once
    stats.rerender();
    daily.rerender();
    expect(stats.result.current).toEqual({ games: 2, totalWords: 5, best: 3 });
    expect(daily.result.current).toMatchObject({ streak: 2, playedToday: true });

    const best = renderHook(() =>
      useBestScores({ finished: true, bigWord: 'trouble', score: 3, durationMinutes: 3, minWordLength: 3, round }),
    );
    expect(best.result.current).toEqual({
      previous: { overall: 2, words: { trouble: 2 } },
      current: { overall: 3, words: { trouble: 3 } },
      isNewBest: true,
    });
  });

  it('forgets the rounds when someone else signs in or the person signs out', () => {
    signIn();
    act(() => useAppStore.getState().setRounds([ROUND]));
    signIn(); // a token refresh: same person
    expect(useAppStore.getState().rounds).toEqual([ROUND]);
    act(() => useAppStore.getState().setAuth('signedOut', null));
    expect(useAppStore.getState().rounds).toBeNull();
    act(() => useAppStore.getState().addRound(ROUND)); // not loaded: nothing to add to
    expect(useAppStore.getState().rounds).toBeNull();
  });
});

describe('saved words in the account', () => {
  it('adds the tab’s words to the account, reads the list back and writes every change', async () => {
    sessionStorage.setItem('word-builder:saved-words', '["tub"]');
    const fake = fakeSupabase({ tables: { saved_words: [{ word: 'rot' }] } });
    signIn();
    const { result } = renderHook(() => useSavedWordsStore(), { wrapper: withClient(fake.client) });
    await waitFor(() => expect(result.current.words).toEqual(['tub', 'rot']));

    act(() => result.current.toggle('blue'));
    await waitFor(() => expect(fake.tables['saved_words']?.map(({ word }) => word)).toEqual(['blue', 'tub', 'rot']));
    act(() => result.current.toggle('blue'));
    act(() => result.current.remove('tub'));
    await waitFor(() => expect(fake.tables['saved_words']).toEqual([{ word: 'rot' }]));
    expect(result.current.words).toEqual(['rot']);
  });

  it('stays in the tab when signed out', () => {
    const fake = fakeSupabase();
    const { result } = renderHook(() => useSavedWordsStore(), { wrapper: withClient(fake.client) });
    act(() => result.current.toggle('blue'));
    expect(result.current.words).toEqual(['blue']);
    expect(fake.from).not.toHaveBeenCalled();
  });
});
