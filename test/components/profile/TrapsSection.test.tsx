import type { SupabaseClient } from '@supabase/supabase-js';
import { act, render, screen, within } from '@testing-library/react';
import { TrapsSection } from '../../../src/components/profile/TrapsSection';
import { SupabaseContext } from '../../../src/hooks/useSupabase';
import { useAppStore } from '../../../src/store/appStore';
import { parseTrapsStats, trapsAccuracy } from '../../../src/utils/trapsStats';

const renderWith = (rpc: () => Promise<unknown>) =>
  render(
    <SupabaseContext value={{ rpc } as unknown as SupabaseClient}>
      <TrapsSection />
    </SupabaseContext>,
  );

describe('the profile’s English Traps stats', () => {
  it('shows the longest streak, traps answered and how many were right', async () => {
    act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'me@example.com' }));
    renderWith(async () => ({ data: { best: 23, answered: 40, correct: 31, runs: 3 }, error: null }));
    const section = await screen.findByRole('region', { name: 'English Traps' });
    expect(within(section).getByText('Longest streak without mistakes').nextSibling).toHaveTextContent('23');
    expect(within(section).getByText('78%')).toBeInTheDocument();
  });

  it('stays hidden before the first answer, when unreadable, or signed out', async () => {
    act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'me@example.com' }));
    for (const reply of [
      async () => ({ data: { best: 0, answered: 0, correct: 0, runs: 0 }, error: null }),
      async () => ({ data: null, error: { message: 'no' } }),
      async () => Promise.reject(new Error('offline')),
    ]) {
      const { unmount } = renderWith(reply);
      await act(async () => {});
      expect(screen.queryByRole('region')).not.toBeInTheDocument();
      unmount();
    }
  });

  it('reads the stats strictly', () => {
    expect(parseTrapsStats({ best: 1, answered: 2, correct: 1, runs: -1 })).toBeNull();
    expect(parseTrapsStats({ best: 1, answered: 2, correct: 1 })).toBeNull();
    expect(parseTrapsStats({ best: 'x', answered: 2, correct: 1, runs: 1 })).toBeNull();
    expect(parseTrapsStats({ best: 1, answered: 'x', correct: 1, runs: 1 })).toBeNull();
    expect(parseTrapsStats(null)).toBeNull();
    expect(trapsAccuracy({ best: 0, answered: 0, correct: 0, runs: 0 })).toBe(0);
  });
});
