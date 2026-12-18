import type { SupabaseClient } from '@supabase/supabase-js';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useCheckedSource } from '../../../../src/games/word-builder/hooks/useCheckedSource';
import { SupabaseContext } from '../../../../src/hooks/useSupabase';
import { useAppStore } from '../../../../src/store/appStore';

const client = { rpc: jest.fn(async () => ({ data: null, error: null })) } as unknown as SupabaseClient;
const wrapper = ({ children }: { children: ReactNode }) => <SupabaseContext value={client}>{children}</SupabaseContext>;

describe('useCheckedSource', () => {
  it('gives members checked rounds, guests only duel turns, and nobody else anything', async () => {
    const { result } = renderHook(() => useCheckedSource(), { wrapper });
    expect(result.current).toBeUndefined();
    act(() => useAppStore.getState().setAuth('guest', { id: 'g1', email: '' }));
    expect(await result.current?.startDaily()).toBeNull();
    expect(client.rpc).not.toHaveBeenCalled();
    act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'a@b.c' }));
    await result.current?.startDaily();
    expect(client.rpc).toHaveBeenCalledWith('start_daily', undefined);
  });
});
