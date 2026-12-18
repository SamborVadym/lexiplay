import type { SignUpDetails, SignUpField, SignUpFields } from '../types/auth';
import type { FieldError } from '../types/validation';
import { cleanText, identityError } from './identity';

/** The details to send, from the form as typed, or the first problem (the same rules as the profile form). */
export const checkSignUpFields = (
  fields: SignUpFields,
): { ok: true; details: SignUpDetails } | { ok: false; problem: FieldError<SignUpField> } => {
  const identity = { nickname: cleanText(fields.nickname), firstName: cleanText(fields.firstName), lastName: cleanText(fields.lastName) };
  const problem = identityError(identity);
  // identityError already refuses a missing nickname; the second test only tells TypeScript so.
  if (problem || identity.nickname === null) return { ok: false, problem: problem ?? { field: 'nickname', key: 'identity.error.nicknameMissing' } };
  return { ok: true, details: { ...fields, ...identity, nickname: identity.nickname } };
};
