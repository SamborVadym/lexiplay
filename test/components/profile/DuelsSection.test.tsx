import type { SupabaseClient } from '@supabase/supabase-js';
import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { DuelsSection } from '../../../src/components/profile/DuelsSection';
import { SupabaseContext } from '../../../src/hooks/useSupabase';
import { useAppStore } from '../../../src/store/appStore';

const at = '2026-12-16T10:00:00Z';
const RECORD = {
  won: 3,
  lost: 1,
  drawn: 0,
  recent: [
    { id: 'd1', at, opponent: { name: 'Ann_A', avatar: 'u1/a.webp' }, status: 'done', outcome: 'won', mine: 4, theirs: 2 },
    { id: 'd2', at, opponent: { name: null, avatar: null }, status: 'done', outcome: 'draw', mine: 1, theirs: 1 },
    { id: 'd3', at, opponent: null, status: 'open', outcome: null, my_turn: 'done', mine: null, theirs: null },
    { id: 'd5', at, opponent: { name: 'Cy_C', avatar: null }, status: 'ready', outcome: null, my_turn: 'ready', mine: null, theirs: null },
    { id: 'd6', at, opponent: { name: 'Di_D', avatar: null }, status: 'ready', outcome: null, my_turn: 'done', mine: null, theirs: null },
    { id: 'd4', at, opponent: { name: 'Bob_B', avatar: null }, status: 'expired', outcome: null, mine: null, theirs: null },
  ],
};

const renderWith = (data: unknown) => {
  const client = {
    rpc: async () => ({ data, error: null }),
    storage: { from: () => ({ getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/${path}` } }) }) },
  } as unknown as SupabaseClient;
  return render(
    <MemoryRouter>
      <SupabaseContext value={client}>
        <DuelsSection />
      </SupabaseContext>
    </MemoryRouter>,
  );
};

const signIn = () => act(() => useAppStore.getState().setAuth('signedIn', { id: 'u2', email: 'me@example.com' }));

describe('the profile’s duels', () => {
  it('shows won, lost and drawn, and the latest duels with links', async () => {
    signIn();
    renderWith(RECORD);
    const section = await screen.findByRole('region', { name: 'Word Builder duels' });
    expect(within(section).getByText('Won').nextSibling).toHaveTextContent('3');
    const links = within(section).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringMatching(/vs Ann_A.*Won 4:2/),
      expect.stringMatching(/vs a friend.*Draw 1:1/),
      expect.stringMatching(/Your duel: nobody has joined yet.*Send the link to a friend/),
      expect.stringMatching(/vs Cy_C.*Your turn: Cy_C is waiting/),
      expect.stringMatching(/vs Di_D.*Waiting for Di_D to play/),
      expect.stringMatching(/vs Bob_B.*Expired/),
    ]);
    expect(links[0]).toHaveAttribute('href', '/word-builder/duel/d1');
  });

  it('invites a first duel, and stays hidden when signed out or unreadable', async () => {
    signIn();
    const { unmount } = renderWith({ won: 0, lost: 0, drawn: 0, recent: [] });
    expect(await screen.findByText('No duels yet. Challenge a friend from Word Builder.')).toBeInTheDocument();
    unmount();
    const broken = renderWith('nope');
    await act(async () => {});
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    broken.unmount();
    act(() => useAppStore.getState().setAuth('signedOut', null));
    renderWith(RECORD);
    await act(async () => {});
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
