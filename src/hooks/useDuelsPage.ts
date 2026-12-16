import { useState } from 'react';
import type { DuelFilter } from '../types/duelRecord';
import { DUELS_PER_PAGE, pageCount } from '../utils/duelRecord';
import { useDuelRecord } from './useDuelRecord';

/** The "All duels" page: its filter and page, and that page of duels. */
export const useDuelsPage = (initial: DuelFilter = 'all') => {
  const [filter, setFilter] = useState<DuelFilter>(initial);
  const [page, setPage] = useState(1);
  const duels = useDuelRecord({ filter, limit: DUELS_PER_PAGE, offset: (page - 1) * DUELS_PER_PAGE });
  const pages = pageCount(duels.record?.total ?? 0);
  return {
    ...duels,
    filter,
    page,
    pages,
    choose: (next: DuelFilter) => {
      setFilter(next);
      setPage(1);
    },
    previous: () => setPage((current) => Math.max(1, current - 1)),
    next: () => setPage((current) => Math.min(pages, current + 1)),
  };
};
