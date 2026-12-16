import { useSearchParams } from 'react-router';
import type { DuelFilter } from '../types/duelRecord';
import { DUEL_FILTERS } from '../utils/duelRecord';

/** The filter the address opens "All duels" with (`?filter=waiting`, from the card's "waiting for your move" line). */
export const useStartFilter = (): DuelFilter => {
  const [params] = useSearchParams();
  return DUEL_FILTERS.find((filter) => filter === params.get('filter')) ?? 'all';
};
