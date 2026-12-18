import { STORAGE_PREFIX } from './storageKeys';

/** Where the time of the last automatic reload is kept, so a missing file can't reload the page over and over. */
export const RELOAD_KEY = `${STORAGE_PREFIX}reloaded-at`;

/** A second automatic reload within this time is not tried; the visitor sees the message instead. */
export const RELOAD_WINDOW_MS = 30_000;

/** What a page that failed shows: `load` when its code couldn't be downloaded, `crash` when it broke while drawing. */
export type PageErrorKind = 'load' | 'crash';

// Chrome/Edge, Firefox and Safari word it differently; Vite's own preload error says "Unable to preload CSS".
const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|Unable to preload|ChunkLoadError|Loading chunk/i;

/**
 * Whether the error is a part of the site that couldn't be downloaded (usually: the site was updated while the tab
 * was open, so the old file names are gone), rather than a bug.
 */
export const isLoadError = (error: unknown): boolean =>
  error instanceof Error && (error.name === 'ChunkLoadError' || CHUNK_ERROR.test(error.message));

export const pageErrorKind = (error: unknown): PageErrorKind => (isLoadError(error) ? 'load' : 'crash');

/**
 * Whether to reload the page by itself to pick up the new version: only for a load error, and at most once in
 * `RELOAD_WINDOW_MS`. Records the attempt when it says yes.
 */
export const shouldReload = (kind: PageErrorKind, storage: Storage = sessionStorage, now: number = Date.now()): boolean => {
  if (kind !== 'load') return false;
  try {
    const last = Number(storage.getItem(RELOAD_KEY));
    if (Number.isFinite(last) && last > 0 && now - last < RELOAD_WINDOW_MS) return false;
    storage.setItem(RELOAD_KEY, String(now));
    return true;
  } catch {
    return false;
  }
};
