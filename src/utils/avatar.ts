import type { MessageKey } from '../types/i18n';

/** Side of the square photo that is stored (enough for the header and the profile, small enough to stay cheap). */
export const AVATAR_SIZE = 256;

/** What the file picker accepts; the browser decodes it, then it is stored as WebP or JPEG. */
export const AVATAR_INPUT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;

/** The original photo may be large (phones); only the shrunk copy is uploaded. */
export const AVATAR_MAX_INPUT_BYTES = 10 * 1024 * 1024;

/** Why a chosen file can't be used, or null when it can. */
export const avatarFileError = (file: Pick<File, 'type' | 'size'>): MessageKey | null => {
  if (!AVATAR_INPUT_TYPES.some((type) => type === file.type)) return 'avatar.error.type';
  if (file.size > AVATAR_MAX_INPUT_BYTES) return 'avatar.error.size';
  return null;
};

/** The centred square to cut from a picture of this size. */
export const centreSquare = (width: number, height: number): { x: number; y: number; side: number } => {
  const side = Math.min(width, height);
  return { x: Math.round((width - side) / 2), y: Math.round((height - side) / 2), side };
};

/** A new name for every upload (inside the owner's folder, as the storage rules require), so no cache shows an old photo. */
export const avatarPath = (userId: string, type: string, now: number): string =>
  `${userId}/avatar-${now}.${type === 'image/webp' ? 'webp' : 'jpg'}`;

/** One or two letters for when there is no photo: from the name, else the email. */
export const initials = (text: string): string => {
  const words = text.split('@')[0]?.split(/[\s._-]+/).filter(Boolean) ?? [];
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
};
