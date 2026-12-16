import { useEffect, useState } from 'react';
import type { CollectionFilter, CollectionSort } from '../types/collection';
import { collectorLevel, filterCollection, rarityOf } from '../utils/collection';
import { useCollection } from './useCollection';

/** The Collection tab: the words for its search, length and order, the collector level, and each word's rarity. */
export const useCollectionView = () => {
  const { collection, failed, reload } = useCollection();
  const [filter, setFilter] = useState<CollectionFilter>({ query: '', length: null, sort: 'newest' });

  // Fresh each time the tab opens: the rounds played since are in it.
  useEffect(() => {
    reload();
  }, [reload]);

  const words = collection ? filterCollection(collection.words, filter) : [];
  return {
    loading: collection === null && !failed,
    failed,
    filter,
    words,
    total: collection?.words.length ?? 0,
    level: collectorLevel(collection?.words.length ?? 0),
    rarity: (players: number) => rarityOf(players, collection?.collectors ?? 0),
    setQuery: (query: string) => setFilter((current) => ({ ...current, query })),
    setLength: (length: number | null) => setFilter((current) => ({ ...current, length })),
    setSort: (sort: CollectionSort) => setFilter((current) => ({ ...current, sort })),
  };
};
