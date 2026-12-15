import { useEffect, useState } from 'react';
import { useLearner, useTranslationLookup } from './useLearner';

export const NOTE_DURATION_MS = 4000;

export type TranslationNote = { word: string; text: string };

/**
 * A short note with the Ukrainian translation of the word that was just accepted, at levels that get translations
 * (so people learn). It goes away after a few seconds or when the next word replaces it; a word without a
 * translation shows nothing. `words` is newest first, like the game's list.
 */
export const useTranslationNote = (
  words: readonly string[],
  fetcherOverride?: (word: string) => Promise<string | null>,
  durationMs = NOTE_DURATION_MS,
): TranslationNote | null => {
  const { translates } = useLearner();
  const lookup = useTranslationLookup();
  const fetcher = fetcherOverride ?? lookup;
  const [note, setNote] = useState<TranslationNote | null>(null);
  const latest = words[0];

  useEffect(() => {
    if (!translates || latest === undefined) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void fetcher(latest).then((text) => {
      if (cancelled) return;
      setNote(text === null ? null : { word: latest, text });
      timer = setTimeout(() => setNote(null), durationMs);
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [latest, translates, fetcher, durationMs]);

  // A note of an earlier word never shows next to a newer one, even for the moment the new lookup takes.
  return translates && note !== null && note.word === latest ? note : null;
};
