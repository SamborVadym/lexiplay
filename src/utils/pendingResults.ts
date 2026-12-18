import type { PendingResult } from '../types/results';
import { storageKey } from './storageKeys';

/** Results waiting to reach the account (`sokeeable:unsent-results`). */
const NAME = 'unsent-results';

/** The database takes at most 50 sent-later results a day; older ones beyond that are dropped first. */
export const PENDING_LIMIT = 50;

const isPending = (value: unknown): value is PendingResult => {
  if (typeof value !== 'object' || value === null) return false;
  const { kind, result } = value as Record<string, unknown>;
  return (
    (kind === 'word-builder' || kind === 'typing-test') &&
    typeof result === 'object' &&
    result !== null &&
    typeof (result as Record<string, unknown>)['clientId'] === 'string'
  );
};

/** Results waiting to reach the account, oldest first. Kept in sessionStorage, like everything in the browser. */
export const readPending = (storage: Storage = sessionStorage): PendingResult[] => {
  try {
    const value: unknown = JSON.parse(storage.getItem(storageKey(NAME, storage)) ?? '[]');
    return Array.isArray(value) ? value.filter(isPending) : [];
  } catch {
    return [];
  }
};

const write = (pending: readonly PendingResult[], storage: Storage): void => {
  try {
    if (pending.length === 0) storage.removeItem(storageKey(NAME, storage));
    else storage.setItem(storageKey(NAME, storage), JSON.stringify(pending));
  } catch {
    // Storage blocked or full: the result just can't wait for later.
  }
};

export const addPending = (item: PendingResult, storage: Storage = sessionStorage): void =>
  write([...readPending(storage), item].slice(-PENDING_LIMIT), storage);

/** Takes out the results that reached the account. */
export const removePending = (clientIds: readonly string[], storage: Storage = sessionStorage): void => {
  const sent = new Set(clientIds);
  write(
    readPending(storage).filter(({ result }) => !sent.has(result.clientId)),
    storage,
  );
};

/** A new id for a result, so sending it twice never counts it twice. */
export const newClientId = (): string => crypto.randomUUID();
