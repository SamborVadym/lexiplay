import type { MessageKey } from './i18n';

/** A form's problem: which field it is in (for `aria-invalid`), and what to say. */
export type FieldError<Field extends string> = { field: Field; key: MessageKey };

/** How strong a new password looks: shown while it is typed. */
export type PasswordStrength = 'weak' | 'fair' | 'strong';
