import { useEffect, useState } from 'react';
import { avatarUrl } from '../../../lib/avatars';
import { useSupabase } from '../../../hooks/useSupabase';
import { invitePlayer, searchPlayers } from '../lib/duels';
import type { InviteReason, PlayerSearch } from '../types/invite';
import { inviteMessageKey, searchable } from '../utils/invite';

/** How long typing pauses before the search runs. */
const SEARCH_DELAY_MS = 350;

type Found = { query: string; search: PlayerSearch | null };

/**
 * "Invite by nickname" on a duel nobody has joined: searches players as the creator types and sends the invitation.
 * `onInvited` runs once an invitation went out (the lobby reads the duel again).
 */
export const useInviteByName = (duelId: string, onInvited: () => void) => {
  const client = useSupabase();
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Found | null>(null);
  const [inviting, setInviting] = useState<string | null>(null);
  const [problem, setProblem] = useState<InviteReason | 'failed' | null>(null);
  const text = query.trim();

  useEffect(() => {
    if (!client || !searchable(text)) return undefined;
    let current = true;
    const timer = setTimeout(() => {
      void searchPlayers(client, text).then((search) => {
        if (current) setFound({ query: text, search });
      });
    }, SEARCH_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [client, text]);

  const fresh = found?.query === text && searchable(text) ? found.search : undefined;

  const invite = async (name: string) => {
    if (!client || inviting) return;
    setInviting(name);
    setProblem(null);
    const result = await invitePlayer(client, duelId, name);
    setInviting(null);
    if (result?.ok) {
      setQuery('');
      onInvited();
    } else {
      setProblem(result ? result.reason : 'failed');
    }
  };

  return {
    query,
    setQuery: (value: string) => {
      setQuery(value);
      setProblem(null);
    },
    players: fresh?.players ?? [],
    /** The search came back and found nobody. */
    noMatches: fresh !== undefined && fresh !== null && !fresh.limited && fresh.players.length === 0,
    /** The text for what went wrong, if anything. */
    messageKey: inviteMessageKey(problem, fresh?.limited === true, fresh === null),
    inviting,
    hasProblem: problem !== null,
    avatarOf: (path: string | null) => (client && path ? avatarUrl(client, path) : null),
    invite: (name: string) => void invite(name),
  };
};
