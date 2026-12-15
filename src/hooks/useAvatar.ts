import { useState, type ChangeEvent } from 'react';
import { avatarUrl, removeAvatar, replaceAvatar } from '../lib/avatars';
import { squareThumbnail } from '../lib/image';
import { useAppStore } from '../store/appStore';
import type { MessageKey } from '../types/i18n';
import { avatarFileError } from '../utils/avatar';
import { useSupabase } from './useSupabase';

/** The photo's address, for showing it (header, profile). */
export const useAvatarUrl = (): string | null => {
  const client = useSupabase();
  const path = useAppStore((state) =>
    state.profile.userId === (state.auth.account?.id ?? null) ? state.profile.avatarPath : null,
  );
  return client && path ? avatarUrl(client, path) : null;
};

/** Choosing a new photo or removing it, with its own busy state and error message. */
export const useAvatar = () => {
  const client = useSupabase();
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const path = useAppStore((state) => (state.profile.userId === userId ? state.profile.avatarPath : null));
  const setAvatarPath = useAppStore((state) => state.setAvatarPath);
  const url = useAvatarUrl();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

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
    if (saved) setAvatarPath(userId, saved);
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
    if (removed) setAvatarPath(userId, null);
    else setError('avatar.error.upload');
  };

  return { url, busy, error, choose, remove: () => void remove() };
};
