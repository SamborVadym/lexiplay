import type { SupabaseClient } from '@supabase/supabase-js';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useChallengePlace } from '../../../../src/games/word-builder/hooks/useChallengePlace';
import type { ChallengeOutcome } from '../../../../src/games/word-builder/types/checked';
import { SupabaseContext } from '../../../../src/hooks/useSupabase';
import { fetchDailyBoard } from '../../../../src/lib/dailyBoard';

const BOARD = { day: '2026-12-16', number: 1, total: 41, top: [], me: { place: 3, score: 9, above: 10, change: null } };

const withClient = (rpc: jest.Mock) => {
  const client = { rpc } as unknown as SupabaseClient;
  return ({ children }: { children: ReactNode }) => <SupabaseContext.Provider value={client}>{children}</SupabaseContext.Provider>;
};

const COUNTED: ChallengeOutcome = { number: 1, counted: true, day: '2026-12-16' };

describe('useChallengePlace', () => {
  it('reads the player’s place on the day’s board after a counted attempt', async () => {
    const rpc = jest.fn(async () => ({ data: BOARD, error: null }));
    const { result } = renderHook(() => useChallengePlace(COUNTED), { wrapper: withClient(rpc) });
    await waitFor(() => expect(result.current).toEqual({ place: 3, total: 41 }));
    expect(rpc).toHaveBeenCalledWith('daily_board', { p_day: '2026-12-16', p_limit: 1 });
  });

  it('has no place for practice, without a database, or when the board can’t be read', async () => {
    const rpc = jest.fn(async () => ({ data: null, error: { message: 'no' } }));
    expect(renderHook(() => useChallengePlace({ ...COUNTED, counted: false }), { wrapper: withClient(rpc) }).result.current).toBeNull();
    expect(renderHook(() => useChallengePlace(COUNTED)).result.current).toBeNull();
    const failing = renderHook(() => useChallengePlace(COUNTED), { wrapper: withClient(rpc) });
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
    expect(failing.result.current).toBeNull();
  });
});

describe('fetchDailyBoard', () => {
  it('asks for today when no day is given, and fails softly', async () => {
    const rpc = jest.fn(async () => ({ data: BOARD, error: null }));
    expect(await fetchDailyBoard({ rpc } as unknown as SupabaseClient, 10)).toEqual(BOARD);
    expect(rpc).toHaveBeenCalledWith('daily_board', { p_day: null, p_limit: 10 });
    const throwing = { rpc: () => Promise.reject(new Error('offline')) } as unknown as SupabaseClient;
    expect(await fetchDailyBoard(throwing, 10)).toBeNull();
  });
});
