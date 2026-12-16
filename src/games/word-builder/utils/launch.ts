import type { RoundRules } from '../types/round';
import { ROUND_MIN_LENGTHS, ROUND_MINUTES } from './config';

/** What an address asks Word Builder to start: today's daily word, one round by given rules, or a new duel. */
export type Launch = { kind: 'daily' } | { kind: 'round'; rules: RoundRules } | { kind: 'duel' };

/** The address parameters a launch uses (dropped once it has started). */
export const LAUNCH_PARAMS = ['play', 'minutes', 'min'] as const;

/** `?play=daily`, `?play=duel`, or `?play=round&minutes=3&min=4` (only the choices the game offers); null for anything else. */
export const parseLaunch = (params: URLSearchParams): Launch | null => {
  const play = params.get('play');
  if (play === 'daily') return { kind: 'daily' };
  if (play === 'duel') return { kind: 'duel' };
  if (play !== 'round') return null;
  const minutes = Number(params.get('minutes'));
  const minLength = Number(params.get('min'));
  if (!ROUND_MINUTES.includes(minutes) || !ROUND_MIN_LENGTHS.includes(minLength)) return null;
  return { kind: 'round', rules: { minLength, seconds: minutes * 60 } };
};
