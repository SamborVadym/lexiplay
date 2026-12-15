import type { AuthLanding } from '../types/auth';

/**
 * Supabase sends the visitor back from an emailed link with the result in the address: an access token and
 * `type=signup` in the hash when the email is confirmed, `error_code` (e.g. `otp_expired`) in the hash or the query when not.
 */
export const readAuthLanding = ({ hash, search }: Pick<Location, 'hash' | 'search'>): AuthLanding | null => {
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  const query = new URLSearchParams(search);
  const errorCode = fragment.get('error_code') ?? query.get('error_code');
  if (errorCode !== null || fragment.has('error') || query.has('error')) {
    return errorCode === 'otp_expired' ? 'linkExpired' : 'linkFailed';
  }
  return fragment.has('access_token') && fragment.get('type') === 'signup' ? 'confirmed' : null;
};
