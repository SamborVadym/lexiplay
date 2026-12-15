import type { SupabaseClient } from '@supabase/supabase-js';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { App } from '../../src/App';
import { useRecordResult } from '../../src/hooks/useResults';
import { SupabaseContext } from '../../src/hooks/useSupabase';
import { useAppStore } from '../../src/store/appStore';
import { addPending, readPending } from '../../src/utils/pendingResults';
import { fakeSupabase } from '../mocks/fakeSupabase';
import { ROUND, TEST } from '../mocks/results';

const user = { id: 'u1', email: 'olena@example.com' };

describe('results sync', () => {
  it('sends results played signed out once someone signs in, and again when back online', async () => {
    addPending({ kind: 'word-builder', result: ROUND });
    const fake = fakeSupabase();
    render(
      <MemoryRouter>
        <App client={fake.client} />
      </MemoryRouter>,
    );
    await screen.findByRole('button', { name: 'Увійти' });
    expect(fake.upserts).toEqual([]);

    act(() => fake.emit('SIGNED_IN', { user }));
    await waitFor(() => expect(readPending()).toEqual([]));
    expect(fake.upserts).toEqual([{ table: 'word_builder_rounds', rows: [expect.objectContaining({ client_id: 'c-1', deferred: true })] }]);
    // Then the account's rounds are read back, including the one just sent.
    await waitFor(() => expect(useAppStore.getState().rounds).toEqual([expect.objectContaining({ clientId: 'c-1' })]));

    addPending({ kind: 'typing-test', result: TEST });
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => expect(readPending()).toEqual([]));
    expect(fake.upserts.at(-1)).toEqual({ table: 'typing_tests', rows: [expect.objectContaining({ client_id: 't-1' })] });
    await waitFor(() => expect(useAppStore.getState().tests).toEqual([expect.objectContaining({ clientId: 't-1' })]));
  });

  it('records a result in the account when signed in, else in the browser', async () => {
    const fake = fakeSupabase();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <SupabaseContext value={fake.client as SupabaseClient}>{children}</SupabaseContext>
    );
    const { result } = renderHook(() => useRecordResult(), { wrapper });
    await act(() => result.current({ kind: 'typing-test', result: TEST }));
    expect(readPending()).toHaveLength(1);
    expect(fake.upserts).toEqual([]);

    act(() => useAppStore.getState().setAuth('signedIn', user));
    await act(() => result.current({ kind: 'word-builder', result: ROUND }));
    expect(fake.upserts).toEqual([{ table: 'word_builder_rounds', rows: [expect.objectContaining({ deferred: false })] }]);

    // Typing tests go into the store at once too, once the account's tests are loaded; never twice.
    act(() => useAppStore.getState().setTests([]));
    await act(() => result.current({ kind: 'typing-test', result: TEST }));
    act(() => useAppStore.getState().addTest(TEST));
    expect(useAppStore.getState().tests).toEqual([TEST]);
    act(() => useAppStore.getState().setAuth('signedOut', null));
    expect(useAppStore.getState().tests).toBeNull();
    act(() => useAppStore.getState().addTest(TEST));
    expect(useAppStore.getState().tests).toBeNull();
  });
});
