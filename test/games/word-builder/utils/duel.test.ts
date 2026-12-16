import type { SupabaseClient } from '@supabase/supabase-js';
import { createDuel, openDuel, rematchDuel, startDuelTurn } from '../../../../src/games/word-builder/lib/duels';
import { canRematch, duelColumns, duelIdFrom, duelInvite, duelPath, duelShareLinks, duelStage, duelUrl, otherPlayer, parseDuel } from '../../../../src/games/word-builder/utils/duel';
import type { DuelView } from '../../../../src/games/word-builder/types/duel';

const ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const RAW = {
  id: ID,
  status: 'ready',
  me: 'opponent',
  deadline: '2026-12-17T10:00:00Z',
  creator: { name: 'Ann_A', avatar: null },
  opponent: { name: null, avatar: 'u2/a.webp' },
  mine: { turn: 'ready' },
  theirs: { turn: 'done' },
  big_word: null,
  winner: null,
};

const view = (overrides: Partial<DuelView> = {}): DuelView => ({ ...(parseDuel(RAW) as DuelView), ...overrides });

describe('duels', () => {
  it('finds the duel in the address', () => {
    expect(duelIdFrom(`duel/${ID}`)).toBe(ID);
    expect(duelIdFrom(`duel/${ID.toUpperCase()}/`)).toBe(ID);
    expect(duelIdFrom('duel/nope')).toBeNull();
    expect(duelIdFrom('')).toBeNull();
    expect(duelIdFrom(undefined)).toBeNull();
    expect(duelPath(ID)).toBe(`/word-builder/duel/${ID}`);
    expect(duelUrl(ID, 'https://x.test/wb')).toBe(`https://x.test/wb/duel/${ID}`);
  });

  it('reads the database’s reply, and nothing broken', () => {
    expect(parseDuel(RAW)).toEqual({
      id: ID,
      status: 'ready',
      me: 'opponent',
      deadline: '2026-12-17T10:00:00Z',
      creator: { name: 'Ann_A', avatar: null },
      opponent: { name: null, avatar: 'u2/a.webp' },
      mine: { turn: 'ready', score: null, words: [], longest: null },
      theirs: { turn: 'done', score: null, words: [], longest: null },
      bigWord: null,
      winner: null,
      rematch: null,
    });
    expect(parseDuel({ ...RAW, me: null, opponent: null, mine: null, theirs: { turn: 'x' }, winner: 'draw', big_word: 'trouble' })).toMatchObject({
      me: null,
      opponent: null,
      mine: null,
      theirs: null,
      winner: 'draw',
      bigWord: 'trouble',
    });
    expect(parseDuel({ ...RAW, mine: { turn: 'done', score: 4, words: ['rot', 1], longest: 3 } })?.mine).toEqual({ turn: 'done', score: 4, words: ['rot'], longest: 3 });
    expect(parseDuel({ ...RAW, status: 'later' })).toBeNull();
    expect(parseDuel(null)).toBeNull();
  });

  it('says what the lobby shows', () => {
    expect(duelStage(view({ status: 'done' }), true)).toBe('done');
    expect(duelStage(view({ me: null }), false)).toBe('signIn');
    expect(duelStage(view({ me: null }), true)).toBe('taken');
    expect(duelStage(view({ me: null, status: 'expired' }), false)).toBe('expired');
    expect(duelStage(view({ mine: { turn: 'playing', score: null, words: [], longest: null }, status: 'expired' }), true)).toBe('resume');
    expect(duelStage(view({ status: 'expired' }), true)).toBe('expired');
    expect(duelStage(view(), true)).toBe('play');
    const played = { turn: 'done' as const, score: 3, words: [], longest: 4 };
    expect(duelStage(view({ mine: played }), true)).toBe('waitingTurn');
    expect(duelStage(view({ mine: played, opponent: null }), true)).toBe('waitingJoin');
    expect(otherPlayer(view())).toEqual({ name: 'Ann_A', avatar: null });
    expect(otherPlayer(view({ me: 'creator' }))?.avatar).toBe('u2/a.webp');
  });

  it('writes the invitation without the word', () => {
    expect(duelInvite('Ann_A')).toBe('Ann_A challenges you to a Word Builder duel! 🧩');
    expect(duelInvite(null)).toBe('You are challenged to a Word Builder duel! 🧩');
    const links = duelShareLinks('https://x.test/d', 'Hi');
    expect(links.map((link) => link.id)).toEqual(['telegram', 'whatsapp', 'viber']);
    expect(links[1]?.href).toBe('https://wa.me/?text=Hi%0Ahttps%3A%2F%2Fx.test%2Fd');
  });

  it('calls the database functions, softly failing', async () => {
    const rpc = jest.fn(async (name: string) => ({
      data: name === 'create_duel' ? ID : name === 'start_duel_turn' ? { session: 's', big_word: 'trouble', possible: 3, minutes: 3, min_length: 3, seconds_left: 180 } : RAW,
      error: null,
    }));
    const client = { rpc } as unknown as SupabaseClient;
    expect(await createDuel(client)).toBe(ID);
    expect(await openDuel(client, ID, true)).toMatchObject({ id: ID });
    expect(rpc).toHaveBeenLastCalledWith('join_duel', { p_duel: ID });
    await openDuel(client, ID, false);
    expect(rpc).toHaveBeenLastCalledWith('get_duel', { p_duel: ID });
    expect((await startDuelTurn(client, ID))?.bigWord).toBe('trouble');

    const empty = { rpc: async () => ({ data: null, error: null }) } as unknown as SupabaseClient;
    expect(await openDuel(empty, ID, false)).toBe('missing');
    expect(await createDuel(empty)).toBeNull();
    const failing = { rpc: () => Promise.reject(new Error('offline')) } as unknown as SupabaseClient;
    expect(await openDuel(failing, ID, true)).toBeNull();
    expect(await startDuelTurn(failing, ID)).toBeNull();
  });

  it('puts the viewer first in a result, whichever side they are', () => {
    const [mine, theirs] = duelColumns(view({ winner: 'them' }));
    expect(mine).toMatchObject({ who: 'me', person: { name: null, avatar: 'u2/a.webp' }, won: false });
    expect(theirs).toMatchObject({ who: 'them', person: { name: 'Ann_A' }, won: true });
    expect(duelColumns(view({ me: 'creator', winner: 'me' }))[0]).toMatchObject({ person: { name: 'Ann_A' }, won: true });
  });

  it('offers a rematch only to the players of a finished duel', () => {
    expect(canRematch(view({ status: 'done' }))).toBe(true);
    expect(canRematch(view({ status: 'expired' }))).toBe(true);
    expect(canRematch(view({ status: 'ready' }))).toBe(false);
    expect(canRematch(view({ status: 'done', me: null }))).toBe(false);
    expect(canRematch(view({ status: 'expired', opponent: null }))).toBe(false);
  });

  it('makes a rematch, or says it can’t', async () => {
    const reply = (data: unknown, error: unknown = null) => ({ rpc: async () => ({ data, error }) }) as unknown as SupabaseClient;
    expect(await rematchDuel(reply(ID), ID)).toBe(ID);
    expect(await rematchDuel(reply(null, { message: 'no' }), ID)).toBeNull();
  });
});
