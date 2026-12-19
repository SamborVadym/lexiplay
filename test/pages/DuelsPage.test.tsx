import type { SupabaseClient } from '@supabase/supabase-js';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { SupabaseContext } from '../../src/hooks/useSupabase';
import { DuelsPage } from '../../src/pages/DuelsPage';
import { useAppStore } from '../../src/store/appStore';

type Args = { p_filter: string; p_limit: number; p_offset: number };

const item = (n: number) => ({
  id: `d${n}`,
  at: '2026-12-16T10:00:00Z',
  opponent: { name: `Player_${n}`, avatar: null },
  status: 'ready',
  outcome: null,
  my_turn: 'ready',
  mine: null,
  theirs: null,
});

const renderAt = (reply: (args: Args) => unknown, address = '/duels', client: SupabaseClient | null = null) => {
  const rpc = jest.fn(async (_name: string, args: Args) => {
    const data = reply(args);
    return data instanceof Error ? { data: null, error: { message: data.message } } : { data, error: null };
  });
  render(
    <MemoryRouter initialEntries={[address]}>
      <SupabaseContext value={client ?? ({ rpc } as unknown as SupabaseClient)}>
        <DuelsPage />
      </SupabaseContext>
    </MemoryRouter>,
  );
  return rpc;
};

const signIn = () => act(() => useAppStore.getState().setAuth('signedIn', { id: 'u2', email: 'me@example.com' }));

describe('the "All duels" page', () => {
  it('lists the duels a page at a time, and filters them', async () => {
    signIn();
    const rpc = renderAt(({ p_offset }) => ({
      won: 0,
      lost: 0,
      drawn: 0,
      your_move: 25,
      total: 25,
      items: Array.from({ length: p_offset === 0 ? 20 : 5 }, (_, index) => item(p_offset + index + 1)),
    }));
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(20);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByText('Your turn: Player_1 is waiting')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(rpc).toHaveBeenLastCalledWith('my_duels', { p_filter: 'all', p_limit: 20, p_offset: 20 });
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Finished' }));
    expect(screen.getByRole('button', { name: 'Finished' })).toHaveAttribute('aria-pressed', 'true');
    expect(rpc).toHaveBeenLastCalledWith('my_duels', { p_filter: 'finished', p_limit: 20, p_offset: 0 });
  });

  it('lists memory duels with their game and times, and links them to their page', async () => {
    signIn();
    renderAt(() => ({
      won: 1,
      lost: 1,
      drawn: 0,
      your_move: 0,
      total: 2,
      items: [
        { ...item(1), game: 'memory-match', status: 'done', outcome: 'won', my_turn: 'done', mine: 30560, theirs: 41200 },
        { ...item(2), status: 'done', outcome: 'lost', my_turn: 'done', mine: 4, theirs: 9 },
      ],
    }));
    expect(await screen.findByText('Won 30.5 s vs 41.2 s')).toBeInTheDocument();
    expect(screen.getByText('Lost 4:9')).toBeInTheDocument();
    expect(screen.getByText('Memory Match')).toBeInTheDocument();
    expect(screen.getByText('Word Builder')).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    expect(links[0]).toHaveAttribute('href', '/memory-match?duel=d1');
    expect(links[1]).toHaveAttribute('href', '/word-builder/duel/d2');
  });

  it('opens on the filter in the address, says when there are none, and when they can’t be loaded', async () => {
    signIn();
    const rpc = renderAt(({ p_filter }) => (p_filter === 'waiting' ? { won: 0, lost: 0, drawn: 0, your_move: 0, total: 0, items: [] } : new Error('offline')), '/duels?filter=waiting');
    expect(await screen.findByText('No duels here.')).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('my_duels', { p_filter: 'waiting', p_limit: 20, p_offset: 0 });
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your duels couldn’t be loaded.');
  });

  it('asks a visitor to sign in', () => {
    renderAt(() => null);
    expect(screen.getByText('Sign in to see your duels.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'All' })).not.toBeInTheDocument();
  });
});
