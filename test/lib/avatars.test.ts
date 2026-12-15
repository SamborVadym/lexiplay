import type { SupabaseClient } from '@supabase/supabase-js';
import { avatarUrl, fetchAvatarPath, removeAvatar, replaceAvatar } from '../../src/lib/avatars';
import { fakeSupabase } from '../mocks/fakeSupabase';

const photo = new Blob(['x'], { type: 'image/webp' });

/** A client whose profile update fails, with the rest from the fake. */
const refusingUpdates = (fake: ReturnType<typeof fakeSupabase>) =>
  ({
    ...fake.client,
    storage: fake.storage,
    from: () => ({ update: () => ({ eq: async () => ({ error: { message: 'permission denied' } }) }) }),
  }) as unknown as SupabaseClient;

describe('avatars', () => {
  it('gives the public address of a photo', () => {
    expect(avatarUrl(fakeSupabase().client, 'u1/a.webp')).toBe('https://cdn.test/avatars/u1/a.webp');
  });

  it('reads the current photo path', async () => {
    expect(await fetchAvatarPath(fakeSupabase({ profile: { avatar_path: 'u1/a.webp' } }).client, 'u1')).toBe('u1/a.webp');
    expect(await fetchAvatarPath(fakeSupabase({ profile: { avatar_path: '' } }).client, 'u1')).toBeNull();
    expect(await fetchAvatarPath(fakeSupabase({ profile: null }).client, 'u1')).toBeNull();
    expect(await fetchAvatarPath(fakeSupabase({ profileError: true }).client, 'u1')).toBeNull();
    const throwing = { from: () => { throw new Error('offline'); } } as unknown as SupabaseClient;
    expect(await fetchAvatarPath(throwing, 'u1')).toBeNull();
  });

  it('uploads a new photo, saves its path and deletes the old one', async () => {
    const fake = fakeSupabase();
    expect(await replaceAvatar(fake.client, 'u1', photo, 'u1/avatar-1.webp', 7)).toBe('u1/avatar-7.webp');
    expect(fake.bucket.upload).toHaveBeenCalledWith('u1/avatar-7.webp', photo, {
      contentType: 'image/webp',
      cacheControl: '31536000',
    });
    expect(fake.updates).toEqual([{ avatar_path: 'u1/avatar-7.webp' }]);
    expect(fake.bucket.remove).toHaveBeenCalledWith(['u1/avatar-1.webp']);

    const first = fakeSupabase();
    expect(await replaceAvatar(first.client, 'u1', photo, null)).toMatch(/^u1\/avatar-\d+\.webp$/);
    expect(first.bucket.remove).not.toHaveBeenCalled();
  });

  it('keeps the old photo when the upload or the profile update fails', async () => {
    const fake = fakeSupabase();
    fake.bucket.upload.mockResolvedValueOnce({ error: { message: 'too big' } });
    expect(await replaceAvatar(fake.client, 'u1', photo, 'u1/old.webp', 7)).toBeNull();
    expect(fake.bucket.remove).not.toHaveBeenCalled();

    fake.bucket.upload.mockRejectedValueOnce(new Error('offline'));
    expect(await replaceAvatar(fake.client, 'u1', photo, 'u1/old.webp', 7)).toBeNull();

    // The profile refuses the new path: the just-uploaded file is cleaned up, the old one stays.
    expect(await replaceAvatar(refusingUpdates(fake), 'u1', photo, 'u1/old.webp', 8)).toBeNull();
    expect(fake.bucket.remove).toHaveBeenCalledWith(['u1/avatar-8.webp']);
    expect(fake.bucket.remove).not.toHaveBeenCalledWith(['u1/old.webp']);
  });

  it('removes the photo, and survives a failed file delete', async () => {
    const fake = fakeSupabase();
    expect(await removeAvatar(fake.client, 'u1', 'u1/a.webp')).toBe(true);
    expect(fake.updates).toEqual([{ avatar_path: null }]);
    expect(fake.bucket.remove).toHaveBeenCalledWith(['u1/a.webp']);

    fake.bucket.remove.mockRejectedValueOnce(new Error('offline'));
    expect(await removeAvatar(fake.client, 'u1', 'u1/b.webp')).toBe(true);

    expect(await removeAvatar(refusingUpdates(fake), 'u1', 'u1/a.webp')).toBe(false);
    const throwing = { ...fake.client, from: () => { throw new Error('offline'); } } as unknown as SupabaseClient;
    expect(await removeAvatar(throwing, 'u1', 'u1/a.webp')).toBe(false);
  });
});
