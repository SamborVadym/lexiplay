import type { SupabaseClient } from '@supabase/supabase-js';
import { invitePlayer, searchPlayers } from '../../../../src/games/word-builder/lib/duels';
import { inviteMessageKey, parseInvite, parsePlayerSearch, searchable } from '../../../../src/games/word-builder/utils/invite';

const client = (reply: () => Promise<unknown>) => ({ rpc: jest.fn(reply) }) as unknown as SupabaseClient;

describe('inviting players by nickname', () => {
  it('searches only worthwhile text', () => {
    expect(['', 'ab', ' ab ', 'abc', ' abc ', 'a'.repeat(20), 'a'.repeat(21)].map(searchable)).toEqual([false, false, false, true, true, true, false]);
  });

  it('reads a search reply and drops broken players', () => {
    expect(parsePlayerSearch({ limited: false, players: [{ name: 'Ann_A', avatar: 'u/a.webp', id: 'x' }, { name: '' }, 5, { name: 'Bo_B' }] })).toEqual({
      limited: false,
      players: [
        { name: 'Ann_A', avatar: 'u/a.webp' },
        { name: 'Bo_B', avatar: null },
      ],
    });
    expect(parsePlayerSearch({ limited: true, players: [] })).toEqual({ limited: true, players: [] });
    expect(parsePlayerSearch({ players: 'no' })).toBeNull();
    expect(parsePlayerSearch(null)).toBeNull();
  });

  it('reads an invitation reply', () => {
    expect(parseInvite({ ok: true, invited: { name: 'Ann_A', avatar: null } })).toEqual({ ok: true, invited: { name: 'Ann_A', avatar: null } });
    expect(parseInvite({ ok: true })).toBeNull();
    expect(parseInvite({ ok: false, reason: 'busy' })).toEqual({ ok: false, reason: 'busy' });
    expect(parseInvite({ ok: false, reason: 'weird' })).toBeNull();
    expect(parseInvite('no')).toBeNull();
  });

  it('picks the text for what went wrong', () => {
    expect(inviteMessageKey('notFound', true, true)).toBe('duel.invite.notFound');
    expect(inviteMessageKey(null, true, true)).toBe('duel.invite.searchLimited');
    expect(inviteMessageKey(null, false, true)).toBe('duel.invite.searchFailed');
    expect(inviteMessageKey(null, false, false)).toBeNull();
  });

  it('calls the database, and is null when it can’t', async () => {
    const search = client(async () => ({ data: { limited: false, players: [{ name: 'Ann_A' }] }, error: null }));
    expect(await searchPlayers(search, 'ann')).toEqual({ limited: false, players: [{ name: 'Ann_A', avatar: null }] });
    expect(search.rpc).toHaveBeenCalledWith('find_players', { p_query: 'ann' });
    expect(await searchPlayers(client(async () => ({ data: null, error: { message: 'no' } })), 'ann')).toBeNull();
    const invite = client(async () => ({ data: { ok: false, reason: 'closed' }, error: null }));
    expect(await invitePlayer(invite, 'd1', 'Ann_A')).toEqual({ ok: false, reason: 'closed' });
    expect(invite.rpc).toHaveBeenCalledWith('invite_to_duel', { p_duel: 'd1', p_nickname: 'Ann_A' });
    expect(await invitePlayer(client(async () => Promise.reject(new Error('offline'))), 'd1', 'Ann_A')).toBeNull();
  });
});
