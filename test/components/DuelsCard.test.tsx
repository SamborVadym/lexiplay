import type { SupabaseClient } from '@supabase/supabase-js';
import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { DuelsCard } from '../../src/components/DuelsCard';
import { SupabaseContext } from '../../src/hooks/useSupabase';
import { useAppStore } from '../../src/store/appStore';

const at = '2026-12-16T10:00:00Z';

const renderWith = (data: unknown) =>
  render(
    <MemoryRouter>
      <SupabaseContext value={{ rpc: async () => ({ data, error: null }) } as unknown as SupabaseClient}>
        <DuelsCard limit={2} />
      </SupabaseContext>
    </MemoryRouter>,
  );

describe('the "Your duels" card', () => {
  it('shows the duels waiting for your turn first, then the latest results', async () => {
    act(() => useAppStore.getState().setAuth('signedIn', { id: 'u2', email: 'me@example.com' }));
    renderWith({
      won: 1,
      lost: 0,
      drawn: 0,
      recent: [
        { id: 'd1', at, opponent: { name: 'Ann_A', avatar: null }, status: 'done', outcome: 'won', my_turn: 'done', mine: 4, theirs: 2 },
        { id: 'd2', at, opponent: { name: 'Bob_B', avatar: null }, status: 'ready', outcome: null, my_turn: 'ready', mine: null, theirs: null },
        { id: 'd3', at, opponent: null, status: 'open', outcome: null, my_turn: 'done', mine: null, theirs: null },
      ],
    });
    const card = await screen.findByRole('region', { name: 'Your duels' });
    expect(within(card).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/word-builder/duel/d2', '/word-builder/duel/d1']);
    expect(within(card).getByText('Your turn: Bob_B is waiting')).toBeInTheDocument();
    expect(within(card).getByText(/same hidden word/)).toBeInTheDocument();
  });

  it('is hidden with no duels', async () => {
    act(() => useAppStore.getState().setAuth('signedIn', { id: 'u2', email: 'me@example.com' }));
    renderWith({ won: 0, lost: 0, drawn: 0, recent: [] });
    await act(async () => {});
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
