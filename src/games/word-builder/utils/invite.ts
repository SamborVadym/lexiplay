import type { MessageKey } from '../types/i18n';
import type { InviteReason, InviteResult, PlayerHit, PlayerSearch } from '../types/invite';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null);

/** The shortest start of a nickname that is searched (nicknames have at least 3 characters). */
const MIN_SEARCH = 3;
const MAX_SEARCH = 20;

/** Whether the typed text is worth a search. */
export const searchable = (query: string): boolean => query.trim().length >= MIN_SEARCH && query.trim().length <= MAX_SEARCH;

const parseHit = (raw: unknown): PlayerHit | null => {
  if (!isRecord(raw)) return null;
  const name = text(raw['name']);
  return name ? { name, avatar: text(raw['avatar']) } : null;
};

/** `find_players`'s answer; null when it isn't one. */
export const parsePlayerSearch = (raw: unknown): PlayerSearch | null => {
  if (!isRecord(raw) || !Array.isArray(raw['players'])) return null;
  return { limited: raw['limited'] === true, players: raw['players'].map(parseHit).filter((hit): hit is PlayerHit => hit !== null) };
};

const REASONS: readonly InviteReason[] = ['closed', 'limit', 'notFound', 'already', 'busy'];

/** `invite_to_duel`'s answer; null when it isn't one. */
export const parseInvite = (raw: unknown): InviteResult | null => {
  if (!isRecord(raw)) return null;
  if (raw['ok'] === true) {
    const invited = parseHit(raw['invited']);
    return invited ? { ok: true, invited } : null;
  }
  const reason = REASONS.find((value) => value === raw['reason']);
  return reason ? { ok: false, reason } : null;
};

/** The text for a failed invitation or search, or null when all is well. */
export const inviteMessageKey = (problem: InviteReason | 'failed' | null, limited: boolean, searchFailed: boolean): MessageKey | null => {
  if (problem) return `duel.invite.${problem}`;
  if (limited) return 'duel.invite.searchLimited';
  return searchFailed ? 'duel.invite.searchFailed' : null;
};
