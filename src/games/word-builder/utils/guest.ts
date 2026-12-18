import type { GuestProblem } from '../types/guest';
import { nameError } from '../../../utils/identity';

/** A guest's name (cleaned, see `cleanText`): needed, and it follows the first-name rule of the database. */
export const guestNameError = (name: string | null): GuestProblem | null => {
  if (name === null) return 'nameMissing';
  return nameError(name) ? 'nameInvalid' : null;
};

/** The message for a problem with playing as a guest. */
export const guestProblemKey = (
  problem: GuestProblem,
): 'duel.guest.nameMissing' | 'duel.guest.nameInvalid' | 'duel.guest.off' | 'duel.guest.failed' => `duel.guest.${problem}`;
