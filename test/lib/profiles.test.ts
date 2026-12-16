import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchProfile, updateProfile } from '../../src/lib/profiles';
import { fakeSupabase } from '../mocks/fakeSupabase';

const throwing = { from: () => { throw new Error('offline'); } } as unknown as SupabaseClient;

describe('profiles', () => {
  it('reads the profile row', async () => {
    const { client, from } = fakeSupabase({ profile: { english_level: 'advanced', ui_language: 'en' } });
    expect(await fetchProfile(client, 'u1')).toEqual({
      settings: { level: 'advanced', language: 'en' },
      avatarPath: null,
      identity: { firstName: null, lastName: null, nickname: null },
      preferences: null,
      showOnLeaderboards: true,
      // No role column in this row (its migration not run): counted as a student, never asked.
      role: 'student',
    });
    expect(from).toHaveBeenCalledWith('profiles');
  });

  it('is null without a row, on an error, or offline', async () => {
    expect(await fetchProfile(fakeSupabase({ profile: null }).client, 'u1')).toBeNull();
    expect(await fetchProfile(fakeSupabase({ profileError: true }).client, 'u1')).toBeNull();
    expect(await fetchProfile(throwing, 'u1')).toBeNull();
  });

  it('writes changes', async () => {
    const { client, updates } = fakeSupabase();
    expect(await updateProfile(client, 'u1', { english_level: 'beginner' })).toBe(true);
    expect(updates).toEqual([{ english_level: 'beginner' }]);
    expect(await updateProfile(throwing, 'u1', { english_level: 'beginner' })).toBe(false);
  });

  it('reports a refused write', async () => {
    const refusing = {
      from: () => ({ update: () => ({ eq: async () => ({ error: { message: 'permission denied' } }) }) }),
    } as unknown as SupabaseClient;
    expect(await updateProfile(refusing, 'u1', { ui_language: 'en' })).toBe(false);
  });
});

describe('profile preferences', () => {
  it('reads the preferences object, and nothing else', async () => {
    const withPrefs = fakeSupabase({ profile: { preferences: { theme: 'light' } } });
    expect((await fetchProfile(withPrefs.client, 'u1'))?.preferences).toEqual({ theme: 'light' });
    const wrong = fakeSupabase({ profile: { preferences: 'x' } });
    expect((await fetchProfile(wrong.client, 'u1'))?.preferences).toBeNull();
  });
});
