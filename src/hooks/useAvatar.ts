import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState, type ChangeEvent } from 'react';
import { avatarUrl, fetchAvatarPath, removeAvatar, replaceAvatar } from '../lib/avatars';
import { squareThumbnail } from '../lib/image';
import type { MessageKey } from '../types/i18n';
import { avatarFileError } from '../utils/avatar';

/** Whose photo path we know (so another account never shows the previous one). */
type Known = { userId: string; path: string | null };

/** The signed-in person's profile photo: its address, and choosing a new one or removing it. */
export const useAvatar = (client: SupabaseClient | null, userId: string | null) => {
  const [known, setKnown] = useState<Known | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  useEffect(() => {
    if (!client || !userId) return undefined;
    let current = true;
    void fetchAvatarPath(client, userId).then((path) => {
      if (current) setKnown({ userId, path });
    });
    return () => {
      current = false;
    };
  }, [client, userId]);

  const path = known !== null && known.userId === userId ? known.path : null;
  const url = client && path ? avatarUrl(client, path) : null;

  const upload = async (file: File) => {
    if (!client || !userId) return;
    const problem = avatarFileError(file);
    setError(problem);
    if (problem) return;
    setBusy(true);
    let photo: Blob;
    try {
      photo = await squareThumbnail(file);
    } catch {
      setBusy(false);
      setError('avatar.error.read');
      return;
    }
    const saved = await replaceAvatar(client, userId, photo, path);
    setBusy(false);
    if (saved) setKnown({ userId, path: saved });
    else setError('avatar.error.upload');
  };

  /** The file input's change: takes the chosen file and empties the input, so the same file can be chosen again. */
  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void upload(file);
  };

  const remove = async () => {
    if (!client || !userId || !path) return;
    setBusy(true);
    setError(null);
    const removed = await removeAvatar(client, userId, path);
    setBusy(false);
    if (removed) setKnown({ userId, path: null });
    else setError('avatar.error.upload');
  };

  return { url, busy, error, choose, remove };
};
