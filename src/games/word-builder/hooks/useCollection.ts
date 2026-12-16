import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSupabase } from '../../../hooks/useSupabase';
import { useAppStore } from '../../../store/appStore';
import { fetchCollection } from '../lib/collection';
import type { Collection } from '../types/collection';

export type CollectionStore = {
  /** False signed out or without Supabase: there is no collection then. */
  available: boolean;
  collection: Collection | null;
  failed: boolean;
  /** Every word collected so far, including this tab's rounds not read back yet. */
  known: ReadonlySet<string>;
  /** Reads the collection again (the database adds a round's words as it is saved). */
  reload: () => void;
  /** Counts a round's words as collected right away, before the collection is read again. */
  note: (words: readonly string[]) => void;
};

/** The player's word collection, owned by `useApp` and shared through `CollectionContext`. */
export const useCollectionStore = (): CollectionStore => {
  const client = useSupabase();
  const userId = useAppStore((state) => (state.auth.status === 'signedIn' ? (state.auth.account?.id ?? null) : null));
  const [loaded, setLoaded] = useState<{ userId: string; collection: Collection | null } | null>(null);
  const [noted, setNoted] = useState<{ userId: string | null; words: ReadonlySet<string> }>({ userId: null, words: new Set() });

  useEffect(() => {
    if (!client || !userId) return undefined;
    let current = true;
    void fetchCollection(client).then((collection) => {
      if (current) setLoaded({ userId, collection });
    });
    return () => {
      current = false;
    };
  }, [client, userId]);

  const collection = loaded && loaded.userId === userId ? loaded.collection : null;
  const extra = noted.userId === userId ? noted.words : null;
  const known = useMemo(() => new Set([...(collection?.words.map((item) => item.word) ?? []), ...(extra ?? [])]), [collection, extra]);
  const reload = useCallback(() => {
    if (!client || !userId) return;
    void fetchCollection(client).then((fresh) => setLoaded((current) => (fresh || current?.userId !== userId ? { userId, collection: fresh } : current)));
  }, [client, userId]);
  const note = useCallback(
    (words: readonly string[]) => setNoted((current) => ({ userId, words: new Set([...(current.userId === userId ? current.words : []), ...words]) })),
    [userId],
  );

  return {
    available: client !== null && userId !== null,
    collection,
    failed: loaded !== null && loaded.userId === userId && loaded.collection === null,
    known,
    reload,
    note,
  };
};

const EMPTY: CollectionStore = { available: false, collection: null, failed: false, known: new Set(), reload: () => {}, note: () => {} };

export const CollectionContext = createContext<CollectionStore>(EMPTY);

export const useCollection = (): CollectionStore => useContext(CollectionContext);
