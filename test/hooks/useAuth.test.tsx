import type { SupabaseClient } from '@supabase/supabase-js';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useAccount, useAuthSync, useSignOut } from '../../src/hooks/useAuth';
import { SupabaseContext } from '../../src/hooks/useSupabase';
import { useAppStore } from '../../src/store/appStore';
import { fakeSupabase } from '../mocks/fakeSupabase';

const renderAuth = (client: SupabaseClient | null) =>
  renderHook(
    () => {
      useAuthSync(client);
      return { ...useAccount(), signOut: useSignOut() };
    },
    { wrapper: ({ children }: { children: ReactNode }) => <SupabaseContext value={client}>{children}</SupabaseContext> },
  );

describe('useAuth', () => {
  it('is signed out without Supabase', async () => {
    const { result } = renderAuth(null);
    expect(result.current.status).toBe('signedOut');
    await act(() => result.current.signOut());
    expect(result.current.status).toBe('signedOut');
  });

  it('is loading until Supabase reports the stored session', async () => {
    const { client } = fakeSupabase({ session: { user: { id: 'u1', email: 'a@b.c' } } });
    const { result } = renderAuth(client);
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('signedIn'));
    expect(result.current.account).toEqual({ id: 'u1', email: 'a@b.c' });
  });

  it('follows sign-in, token refresh and sign-out, and closes any dialog on sign-out', async () => {
    const { client, emit, auth } = fakeSupabase();
    const { result, unmount } = renderAuth(client);
    await waitFor(() => expect(result.current.status).toBe('signedOut'));

    act(() => emit('SIGNED_IN', { user: { id: 'u1', email: 'a@b.c' } }));
    expect(result.current.account).toEqual({ id: 'u1', email: 'a@b.c' });
    const before = result.current.account;
    act(() => emit('TOKEN_REFRESHED', { user: { id: 'u1', email: 'a@b.c' } }));
    expect(result.current.account).toBe(before);

    act(() => useAppStore.getState().openDialog('signIn'));
    await act(() => result.current.signOut());
    expect(auth.signOut).toHaveBeenCalled();
    expect(result.current.status).toBe('signedOut');
    expect(result.current.account).toBeNull();
    expect(useAppStore.getState().dialog).toBeNull();

    unmount();
    const subscription = auth.onAuthStateChange.mock.results[0]?.value.data.subscription;
    expect(subscription?.unsubscribe).toHaveBeenCalled();
  });
});
