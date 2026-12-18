/** A player found by nickname: the name and photo everyone may see, never an id or an email. */
export type PlayerHit = { name: string; avatar: string | null };

/** The answer to a nickname search; `limited` when too many searches were made (the list is then empty). */
export type PlayerSearch = { players: PlayerHit[]; limited: boolean };

/** Why an invitation was not sent: not the player's open duel, too many today, no such player, already invited, or the player has too many waiting. */
export type InviteReason = 'closed' | 'limit' | 'notFound' | 'already' | 'busy';

export type InviteResult = { ok: true; invited: PlayerHit } | { ok: false; reason: InviteReason };
