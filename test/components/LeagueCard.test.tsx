import type { SupabaseClient } from '@supabase/supabase-js';
import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { LeagueCard } from '../../src/components/LeagueCard';
import { LeagueSection } from '../../src/components/profile/LeagueSection';
import { SupabaseContext } from '../../src/hooks/useSupabase';
import { useAppStore } from '../../src/store/appStore';

const ends = new Date(Date.now() + 3.5 * 86_400_000).toISOString();
const entry = (place: number, points: number, me = false) => ({ name: `Player_${place}`, avatar: null, points, place, me });
const LEAGUE = {
  week: '2026-12-14',
  ends_at: ends,
  points: 40,
  hidden: false,
  tier: 1,
  place: 8,
  size: 12,
  promote: 5,
  demote: 5,
  to_promotion: 31,
  group: Array.from({ length: 12 }, (_, index) => entry(index + 1, 200 - index * 10, index === 7)),
  history: [
    { week: '2026-12-07', tier: 0, place: 2, points: 900, move: 'up' },
    { week: '2026-11-30', tier: 0, place: 9, points: 50, move: 'stay' },
  ],
};

const renderWith = (data: unknown, node = <LeagueCard id="t" />) =>
  render(
    <MemoryRouter>
      <SupabaseContext value={{ rpc: async () => ({ data, error: null }) } as unknown as SupabaseClient}>{node}</SupabaseContext>
    </MemoryRouter>,
  );

const signIn = () => act(() => useAppStore.getState().setAuth('signedIn', { id: 'u2', email: 'me@example.com' }));

describe('the league card', () => {
  it('shows the group with its zones and the points to the promotion zone', async () => {
    signIn();
    renderWith(LEAGUE);
    const card = await screen.findByRole('region', { name: 'Silver league · #8 of 12' });
    expect(within(card).getByText('Your points this week: 40 · Days left: 4')).toBeInTheDocument();
    expect(within(card).getByText('On Monday the top 5 move up a tier, the bottom 5 move down.')).toBeInTheDocument();
    const rows = within(card).getAllByRole('listitem');
    expect(rows).toHaveLength(12);
    expect(rows[0]).toHaveClass('border-emerald-400');
    expect(rows[6]).toHaveClass('border-transparent');
    expect(rows[7]).toHaveTextContent('You');
    expect(rows[11]).toHaveClass('border-rose-400');
    expect(within(card).getByRole('link', { name: 'Points to the promotion zone: 31. Play' })).toHaveAttribute('href', '/word-builder');
  });

  it('says how to join, why a hidden player has no league, and when you are in the promotion zone', async () => {
    signIn();
    const { unmount } = renderWith({ ...LEAGUE, tier: null, place: null, size: null, to_promotion: null, group: [] });
    expect(await screen.findByText(/Play any game this week to join a league/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Play to score points' })).toBeInTheDocument();
    unmount();
    const hidden = renderWith({ ...LEAGUE, hidden: true, tier: null, place: null, size: null, to_promotion: null, group: [] });
    expect(await screen.findByText(/You are hidden from leaderboards/)).toBeInTheDocument();
    hidden.unmount();
    renderWith({ ...LEAGUE, place: 2, to_promotion: null });
    expect(await screen.findByRole('link', { name: 'You’re in the promotion zone: keep it' })).toBeInTheDocument();
  });

  it('is hidden when signed out or unreadable', async () => {
    signIn();
    const broken = renderWith('nope');
    await act(async () => {});
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    broken.unmount();
    act(() => useAppStore.getState().setAuth('signedOut', null));
    renderWith(LEAGUE);
    await act(async () => {});
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});

describe('the profile’s league history', () => {
  it('lists each finished week, and stays hidden with none', async () => {
    signIn();
    const { unmount } = renderWith(LEAGUE, <LeagueSection />);
    const section = await screen.findByRole('region', { name: 'Weekly leagues' });
    const weeks = within(section).getAllByRole('listitem');
    expect(weeks[0]).toHaveTextContent(/Bronze.*#2, 900 points.*Moved up/);
    expect(weeks[1]).toHaveTextContent(/Stayed/);
    unmount();
    renderWith({ ...LEAGUE, history: [] }, <LeagueSection />);
    await act(async () => {});
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
