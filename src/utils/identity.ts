import type { MessageKey } from '../types/i18n';
import type { Identity } from '../types/profile';

export const NAME_MAX = 40;
export const NICKNAME_MIN = 3;
export const NICKNAME_MAX = 20;

/** The same rule as the database: Latin or Ukrainian letters, digits, "_", "." and "-". */
const NICKNAME_PATTERN = /^[A-Za-z0-9_.А-ЩЬЮЯЄІЇҐа-щьюяєіїґ-]+$/;

/** Trimmed, inner spaces collapsed; empty becomes null (not set). */
export const cleanText = (raw: string): string | null => {
  const text = raw.trim().replace(/\s+/g, ' ');
  return text === '' ? null : text;
};

export const nameError = (name: string | null): MessageKey | null =>
  name !== null && name.length > NAME_MAX ? 'identity.error.nameLength' : null;

export const nicknameError = (nickname: string | null): MessageKey | null => {
  if (nickname === null) return null;
  if (nickname.length < NICKNAME_MIN || nickname.length > NICKNAME_MAX) return 'identity.error.nicknameLength';
  return NICKNAME_PATTERN.test(nickname) ? null : 'identity.error.nicknameChars';
};

/** The first problem with the whole form, or null. */
export const identityError = (identity: Identity): MessageKey | null =>
  nameError(identity.firstName) ?? nameError(identity.lastName) ?? nicknameError(identity.nickname);

/** What other people see: the nickname, else the first name; null when neither is set (the app then says "Player"). */
export const getPublicName = ({ nickname, firstName }: Pick<Identity, 'nickname' | 'firstName'>): string | null =>
  nickname ?? firstName;
