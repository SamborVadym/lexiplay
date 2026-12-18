import type { SupabaseClient } from '@supabase/supabase-js';
import { act, screen, within } from '@testing-library/react';
import { render } from '../../mocks/renderInRouter';
import { SentenceSection } from '../../../src/components/profile/SentenceSection';
import { LanguageContext } from '../../../src/hooks/useI18n';
import { SupabaseContext } from '../../../src/hooks/useSupabase';
import { useAppStore } from '../../../src/store/appStore';
import { dayKey } from '../../../src/utils/activity';

const renderWith = (rpc: jest.Mock) =>
  render(
    <LanguageContext value="en">
      <SupabaseContext value={{ rpc } as unknown as SupabaseClient}>
        <SentenceSection />
      </SupabaseContext>
    </LanguageContext>,
  );

const today = new Date();
const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
const STATS = {
  answered: 20,
  solved: 18,
  first_try: 15,
  average_ms: 8400,
  best_ms: null,
  best: 7,
  days: [dayKey(yesterday), dayKey(today)],
  topics: [{ topic: 'questions', answered: 2, first_try: 2 }, { topic: 'word-order', answered: 4, first_try: 1 }],
  tricky: [{ id: 's1', sentence: 'Where do you live?', translation_uk: 'Де ти живеш?', misses: 2 }],
};

describe('the profile’s Sentence Builder stats', () => {
  beforeEach(() => act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'me@example.com' })));

  it('shows the totals, the topics weakest first and the tricky sentences with a practice link', async () => {
    const rpc = jest.fn(async () => ({ data: STATS, error: null }));
    renderWith(rpc);
    const section = await screen.findByRole('region', { name: 'Sentence Builder' });
    expect(rpc).toHaveBeenCalledWith('my_sentence_stats', { p_offset_minutes: -today.getTimezoneOffset() });
    const value = (label: string) => within(section).getByText(label).nextSibling;
    expect(value('Sentences solved')).toHaveTextContent('18');
    expect(value('Right on the first try')).toHaveTextContent('75%');
    expect(value('Average time')).toHaveTextContent('8.4 s');
    expect(value('Fastest')).toHaveTextContent('–');
    expect(value('Longest streak')).toHaveTextContent('7');
    expect(value('Days in a row')).toHaveTextContent('2');
    expect(within(section).getAllByRole('listitem')[0]).toHaveTextContent('Word order 25%');
    expect(within(section).getByText('Where do you live?')).toBeInTheDocument();
    expect(within(section).getByText('Missed: 2')).toBeInTheDocument();
    expect(within(section).getByRole('link', { name: 'Practise these' })).toHaveAttribute('href', '/sentence-builder?practice=1');
  });

  it('shows no topics or tricky list when there are none', async () => {
    renderWith(jest.fn(async () => ({ data: { ...STATS, topics: [], tricky: [], best_ms: 3000 }, error: null })));
    const section = await screen.findByRole('region', { name: 'Sentence Builder' });
    expect(within(section).getByText('Fastest').nextSibling).toHaveTextContent('3 s');
    expect(within(section).queryByRole('link')).not.toBeInTheDocument();
  });

  it('stays hidden before the first sentence, and when the stats can’t be read', async () => {
    const { unmount } = renderWith(jest.fn(async () => ({ data: { ...STATS, answered: 0, tricky: [] }, error: null })));
    await act(async () => {});
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    unmount();
    renderWith(jest.fn(async () => Promise.reject(new Error('offline'))));
    await act(async () => {});
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('asks nothing when signed out', async () => {
    act(() => useAppStore.getState().setAuth('signedOut', null));
    const rpc = jest.fn();
    renderWith(rpc);
    await act(async () => {});
    expect(rpc).not.toHaveBeenCalled();
  });
});
