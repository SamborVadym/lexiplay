import type { SupabaseClient } from '@supabase/supabase-js';
import { avatarPath } from '../utils/avatar';

const BUCKET = 'avatars';

/** The photo's public address (the bucket is public; only the owner can change it). */
export const avatarUrl = (client: SupabaseClient, path: string): string => client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

/** The path of the signed-in person's current photo; null when there is none or it can't be read. */
export const fetchAvatarPath = async (client: SupabaseClient, userId: string): Promise<string | null> => {
  try {
    const { data, error } = await client.from('profiles').select('avatar_path').eq('id', userId).maybeSingle();
    const path: unknown = error || !data ? null : (data as Record<string, unknown>)['avatar_path'];
    return typeof path === 'string' && path !== '' ? path : null;
  } catch {
    return null;
  }
};

const setAvatarPath = async (client: SupabaseClient, userId: string, path: string | null): Promise<boolean> => {
  const { error } = await client.from('profiles').update({ avatar_path: path }).eq('id', userId);
  return !error;
};

/** Best effort: a file left behind only costs a little storage. */
const deleteFile = async (client: SupabaseClient, path: string | null): Promise<void> => {
  if (!path) return;
  try {
    await client.storage.from(BUCKET).remove([path]);
  } catch {
    // Offline: the old file stays, nothing shows it.
  }
};

/** Uploads a new photo, points the profile at it and deletes the old one. The new path, or null when it failed. */
export const replaceAvatar = async (
  client: SupabaseClient,
  userId: string,
  photo: Blob,
  previous: string | null,
  now = Date.now(),
): Promise<string | null> => {
  const path = avatarPath(userId, photo.type, now);
  try {
    const { error } = await client.storage.from(BUCKET).upload(path, photo, { contentType: photo.type, cacheControl: '31536000' });
    if (error) return null;
    if (!(await setAvatarPath(client, userId, path))) {
      await deleteFile(client, path);
      return null;
    }
  } catch {
    return null;
  }
  await deleteFile(client, previous);
  return path;
};

/** Takes the photo off the profile and deletes the file; reports whether it worked. */
export const removeAvatar = async (client: SupabaseClient, userId: string, path: string): Promise<boolean> => {
  try {
    if (!(await setAvatarPath(client, userId, null))) return false;
  } catch {
    return false;
  }
  await deleteFile(client, path);
  return true;
};
