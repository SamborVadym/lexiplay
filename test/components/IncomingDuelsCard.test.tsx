import type { SupabaseClient } from '@supabase/supabase-js';
import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { IncomingDuelsCard } from '../../src/components/IncomingDuelsCard';
import { SupabaseContext } from '../../src/hooks/useSupabase';
import { useAppStore } from '../../src/store/appStore';

const at = '2026-12-16T10:00:00Z';
const item = (id: string, status: string, myTurn: string, name = 'Olena_K') => ({
  id,
  at,
  opponent: { name, avatar: null },
  status,
  outcome: null,
  my_turn: myTurn,
  mine: null,
  theirs: null,
});
const record = (items: unknown[]) => ({ won: 0, lost: 0, drawn: 0, your_move: items.length, total: items.length, items });

const renderWith = (data: unknown) => {
  const rpc = jest.fn(async () => ({ data, error: null }));
  const client = { rpc, storage: { from: () => ({ getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/${path}` } }) }) } } as unknown as SupabaseClient;
  return {
    rpc,
    ...render(
      <MemoryRouter>
        <SupabaseContext value={client}>
          <IncomingDuelsCard />
        </SupabaseContext>
      </MemoryRouter>,
    ),
  };
};

const signIn = () => act(() => useAppStore.getState().setAuth('signedIn', { id: 'u2', email: 'me@example.com' }));

describe('the home page’s incoming duels', () => {
  it('lists invitations and duels where it is your turn, with a link to each', async () => {
    signIn();
    const { rpc } = renderWith(record([item('d1', 'invited', 'ready'), item('d2', 'ready', 'done', 'Bo_B'), item('d3', 'ready', 'ready', 'Ann_A')]));
    const card = await screen.findByRole('region', { name: 'Your move in a duel' });
    expect(rpc).toHaveBeenCalledWith('my_duels', { p_filter: 'waiting', p_limit: 50, p_offset: 0 });
    expect(within(card).getByRole('link', { name: /Olena_K invited you/ })).toHaveAttribute('href', '/word-builder/duel/d1');
    expect(within(card).getByRole('link', { name: /Your turn: Ann_A is waiting/ })).toHaveAttribute('href', '/word-builder/duel/d3');
    expect(within(card).queryByText(/Bo_B/)).not.toBeInTheDocument();
    expect(within(card).queryByRole('link', { name: 'All duels waiting for you' })).not.toBeInTheDocument();
  });

  it('shows three and links to the rest', async () => {
    signIn();
    renderWith(record(['a', 'b', 'c', 'd'].map((id) => item(id, 'invited', 'ready'))));
    const card = await screen.findByRole('region', { name: 'Your move in a duel' });
    expect(within(card).getAllByRole('listitem')).toHaveLength(3);
    expect(within(card).getByRole('link', { name: 'All duels waiting for you' })).toHaveAttribute('href', '/duels?filter=waiting');
  });

  it('is hidden with nothing waiting, or signed out', async () => {
    signIn();
    const { rpc, unmount } = renderWith(record([item('d2', 'ready', 'done')]));
    await act(async () => {
      await Promise.resolve();
    });
    expect(rpc).toHaveBeenCalled();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    unmount();
    act(() => useAppStore.getState().setAuth('signedOut', null));
    renderWith(record([item('d1', 'invited', 'ready')]));
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
