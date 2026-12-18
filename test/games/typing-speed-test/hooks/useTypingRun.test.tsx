import type { SupabaseClient } from '@supabase/supabase-js';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useTypingRun } from '../../../../src/games/typing-speed-test/hooks/useTypingRun';
import { SupabaseContext } from '../../../../src/hooks/useSupabase';
import { useAppStore } from '../../../../src/store/appStore';

const START = { duration: 60, variant: 'paragraphs', stopOnError: true, text: 'The morning train' } as const;
const withClient = (rpc: jest.Mock) => ({ children }: { children: ReactNode }) => (
  <SupabaseContext value={{ rpc } as unknown as SupabaseClient}>{children}</SupabaseContext>
);
const signIn = () => act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'olena@example.com' }));

describe('useTypingRun', () => {
  it('starts a run on the server when signed in, and hands it over once', async () => {
    signIn();
    const rpc = jest.fn(async () => ({ data: 'x', error: null }));
    const { result } = renderHook(() => useTypingRun(), { wrapper: withClient(rpc) });

    act(() => result.current.begin(START));
    expect(rpc).toHaveBeenCalledWith('start_typing_run', expect.objectContaining({ p_duration: 60, p_text: 'The morning train' }));
    const run = result.current.take();
    expect(run?.id).toEqual(expect.any(String));
    expect(await run?.started).toBe(true);
    expect(result.current.take()).toBeNull();
  });

  it('forgets a run that was cancelled', () => {
    signIn();
    const { result } = renderHook(() => useTypingRun(), { wrapper: withClient(jest.fn(async () => ({ data: 'x', error: null }))) });

    act(() => result.current.begin(START));
    act(() => result.current.cancel());
    expect(result.current.take()).toBeNull();
  });

  it('makes no run when signed out or without a server', () => {
    const rpc = jest.fn();
    const signedOut = renderHook(() => useTypingRun(), { wrapper: withClient(rpc) });
    act(() => signedOut.result.current.begin(START));
    expect(signedOut.result.current.take()).toBeNull();

    signIn();
    const noServer = renderHook(() => useTypingRun());
    act(() => noServer.result.current.begin(START));
    expect(noServer.result.current.take()).toBeNull();
    expect(rpc).not.toHaveBeenCalled();
  });
});
