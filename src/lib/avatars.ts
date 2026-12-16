import type { SupabaseClient } from '@supabase/supabase-js';
import { avatarPath } from '../utils/avatar';

const BUCKET = 'avatars';

/** The photo's public address (the bucket is public; only the owner can change it). */
export const avatarUrl = (client: SupabaseClient, path: string): string => client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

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

/** Deletes every photo file in the person's folder (before the account goes); reports whether it worked. */
export const removeAllAvatars = async (client: SupabaseClient, userId: string): Promise<boolean> => {
  try {
    const bucket = client.storage.from(BUCKET);
    const { data, error } = await bucket.list(userId);
    if (error || !data) return false;
    if (data.length === 0) return true;
    const removed = await bucket.remove(data.map(({ name }) => `${userId}/${name}`));
    return !removed.error;
  } catch {
    return false;
  }
};
