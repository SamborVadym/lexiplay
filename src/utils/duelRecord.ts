import type { DuelItemState, DuelRecord, DuelRecordItem } from '../types/duelRecord';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const count = (value: unknown): number | null => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null);
const text = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null);

const STATUSES: readonly DuelRecordItem['status'][] = ['open', 'ready', 'done', 'expired'];
const OUTCOMES: readonly NonNullable<DuelRecordItem['outcome']>[] = ['won', 'lost', 'draw'];
const TURNS: readonly NonNullable<DuelRecordItem['myTurn']>[] = ['ready', 'playing', 'done'];

const parseItem = (raw: unknown): DuelRecordItem | null => {
  if (!isRecord(raw)) return null;
  const id = text(raw['id']);
  const at = text(raw['at']);
  const status = STATUSES.find((value) => value === raw['status']);
  if (!id || !at || !status) return null;
  const opponent = raw['opponent'];
  return {
    id,
    at,
    opponent: isRecord(opponent) ? { name: text(opponent['name']), avatar: text(opponent['avatar']) } : null,
    status,
    outcome: OUTCOMES.find((value) => value === raw['outcome']) ?? null,
    myTurn: TURNS.find((value) => value === raw['my_turn']) ?? null,
    mine: count(raw['mine']),
    theirs: count(raw['theirs']),
  };
};

/** `my_duel_record()`'s answer; null when it isn't one. Unreadable duels are left out. */
export const parseDuelRecord = (raw: unknown): DuelRecord | null => {
  if (!isRecord(raw)) return null;
  const won = count(raw['won']);
  const lost = count(raw['lost']);
  const drawn = count(raw['drawn']);
  if (won === null || lost === null || drawn === null || !Array.isArray(raw['recent'])) return null;
  const recent = raw['recent'].map(parseItem).filter((item): item is DuelRecordItem => item !== null);
  return { won, lost, drawn, recent };
};

/**
 * A duel's result, or what happens next: play first (your own new duel), your turn (the other player is waiting),
 * send the link, or wait for the other player. `inProgress` when the database doesn't say whose turn it is.
 */
export const duelItemState = (item: DuelRecordItem): DuelItemState => {
  if (item.outcome) return item.outcome;
  if (item.status !== 'open' && item.status !== 'ready') return 'expired';
  if (item.myTurn === null) return 'inProgress';
  if (item.myTurn !== 'done') return item.status === 'open' ? 'playFirst' : 'yourTurn';
  return item.status === 'open' ? 'waitingJoin' : 'waitingTurn';
};

const needsYou = (item: DuelRecordItem): boolean => ['playFirst', 'yourTurn'].includes(duelItemState(item));

/** The duels worth a look now: the ones waiting for you first, then the latest others. */
export const duelsToShow = (items: readonly DuelRecordItem[], limit: number): DuelRecordItem[] => {
  // A duel that expired before anyone joined has nothing left to see.
  const worth = items.filter((item) => item.status !== 'expired' || item.opponent !== null);
  return [...worth.filter(needsYou), ...worth.filter((item) => !needsYou(item))].slice(0, limit);
};

/** Where a duel of the record opens (Word Builder's duel page). */
export const duelRecordPath = (id: string): string => `/word-builder/duel/${id}`;
