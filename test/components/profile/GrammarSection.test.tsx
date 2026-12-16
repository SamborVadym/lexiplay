import type { SupabaseClient } from '@supabase/supabase-js';
import { act, render, screen, within } from '@testing-library/react';
import { GrammarSection } from '../../../src/components/profile/GrammarSection';
import { SupabaseContext } from '../../../src/hooks/useSupabase';
import { useAppStore } from '../../../src/store/appStore';

const renderWith = (rpc: jest.Mock) =>
  render(
    <SupabaseContext value={{ rpc } as unknown as SupabaseClient}>
      <GrammarSection />
    </SupabaseContext>,
  );

describe('the profile’s Grammar Quiz stats', () => {
  beforeEach(() => act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'me@example.com' })));

  it('shows the longest streak, questions answered and how many were right', async () => {
    const rpc = jest.fn(async () => ({ data: { best: 17, answered: 50, correct: 40, runs: 5 }, error: null }));
    renderWith(rpc);
    const section = await screen.findByRole('region', { name: 'Grammar Quiz' });
    expect(rpc).toHaveBeenCalledWith('my_grammar_stats');
    expect(within(section).getByText('Longest streak without mistakes').nextSibling).toHaveTextContent('17');
    expect(within(section).getByText('80%')).toBeInTheDocument();
  });

  it('stays hidden before the first answer', async () => {
    renderWith(jest.fn(async () => ({ data: { best: 0, answered: 0, correct: 0, runs: 0 }, error: null })));
    await act(async () => {});
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
