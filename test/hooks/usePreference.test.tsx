import type { SupabaseClient } from '@supabase/supabase-js';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { usePreference } from '../../src/hooks/usePreference';
import { SupabaseContext } from '../../src/hooks/useSupabase';
import { savePreferences } from '../../src/lib/profiles';
import { NO_IDENTITY, useAppStore } from '../../src/store/appStore';
import type { Preferences } from '../../src/types/profile';
import { fakeSupabase } from '../mocks/fakeSupabase';

const isSize = (value: unknown): value is number => typeof value === 'number';

const setup = (initial: number, preferences: Preferences | null, client: SupabaseClient | null = fakeSupabase().client) => {
  const wrapper = ({ children }: { children: ReactNode }) => <SupabaseContext value={client}>{children}</SupabaseContext>;
  const hook = renderHook(
    () => {
      const [size, setSize] = useState(initial);
      usePreference('size', size, isSize, setSize);
      return { size, setSize };
    },
    { wrapper },
  );
  const signIn = (id = 'u1') => {
    act(() => useAppStore.getState().setAuth('signedIn', { id, email: `${id}@example.com` }));
    act(() => useAppStore.getState().setProfile(id, { avatarPath: null, identity: NO_IDENTITY, preferences }));
  };
  return { ...hook, signIn };
};

const saved = () => useAppStore.getState().profile.preferences;

describe('usePreference', () => {
  it('does nothing signed out', () => {
    const { result } = setup(2, { size: 5 });
    expect(result.current.size).toBe(2);
    expect(saved()).toBeNull();
  });

  it('takes the account’s value on sign-in, then saves every change', async () => {
    const fake = fakeSupabase();
    const { result, signIn } = setup(2, { size: 5, other: true }, fake.client as SupabaseClient);
    signIn();
    expect(result.current.size).toBe(5);
    expect(fake.updates).toEqual([]);
    act(() => result.current.setSize(7));
    expect(saved()).toEqual({ size: 7, other: true });
    expect(fake.updates).toEqual([{ preferences: { size: 7, other: true } }]);
  });

  it('fills a missing or unusable value from the local one', () => {
    const fake = fakeSupabase();
    const { result, signIn } = setup(3, { size: 'big' }, fake.client as SupabaseClient);
    signIn();
    expect(result.current.size).toBe(3);
    expect(fake.updates).toEqual([{ preferences: { size: 3 } }]);
  });

  it('keeps an equal value as it is', () => {
    const fake = fakeSupabase();
    const { signIn } = setup(5, { size: 5 }, fake.client as SupabaseClient);
    signIn();
    expect(fake.updates).toEqual([]);
  });

  it('waits for the preferences column', () => {
    const fake = fakeSupabase();
    const { signIn } = setup(5, null, fake.client as SupabaseClient);
    signIn();
    expect(fake.updates).toEqual([]);
  });

  it('works without Supabase', () => {
    const { result, signIn } = setup(4, { size: 9 }, null);
    signIn();
    expect(result.current.size).toBe(4);
  });
});

describe('savePreferences', () => {
  it('reports a failed write', async () => {
    const failing = { from: () => ({ update: () => ({ eq: async () => ({ error: { message: 'no' } }) }) }) };
    expect(await savePreferences(failing as unknown as SupabaseClient, 'u1', {})).toBe(false);
    const throwing = { from: () => { throw new Error('offline'); } };
    expect(await savePreferences(throwing as unknown as SupabaseClient, 'u1', {})).toBe(false);
  });
});
