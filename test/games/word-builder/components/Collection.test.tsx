import type { SupabaseClient } from '@supabase/supabase-js';
import { act, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MyWordsScreen } from '../../../../src/games/word-builder/components/MyWordsScreen';
import { CollectionContext, useCollectionStore } from '../../../../src/games/word-builder/hooks/useCollection';
import { useNewWords } from '../../../../src/games/word-builder/hooks/useNewWords';
import { SavedWordsContext, type SavedWords } from '../../../../src/games/word-builder/hooks/useSavedWords';
import { SupabaseContext } from '../../../../src/hooks/useSupabase';
import { useAppStore } from '../../../../src/store/appStore';

const REPLY = {
  collectors: 10,
  words: [
    { word: 'rot', first: '2026-12-01T10:00:00Z', times: 3, players: 8, uk: 'гниль' },
    { word: 'trouble', first: '2026-12-02T10:00:00Z', times: 1, players: 1, uk: null },
  ],
};

const signIn = () => act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'me@example.com' }));

const WithCollection = ({ saved, children }: { saved: SavedWords | undefined; children: ReactNode }) => {
  const collection = useCollectionStore();
  const content = <CollectionContext value={collection}>{children}</CollectionContext>;
  return saved ? <SavedWordsContext value={saved}>{content}</SavedWordsContext> : content;
};

const Providers = ({ client, saved, children }: { client: SupabaseClient | null; saved?: SavedWords; children: ReactNode }) => (
  <SupabaseContext.Provider value={client}>
    <WithCollection saved={saved}>{children}</WithCollection>
  </SupabaseContext.Provider>
);

const clientWith = (reply: () => unknown) => {
  const rpc = jest.fn(async () => {
    const data = reply();
    return data instanceof Error ? { data: null, error: { message: data.message } } : { data, error: null };
  });
  return { rpc, client: { rpc } as unknown as SupabaseClient };
};

describe('the Collection tab', () => {
  it('is only there when signed in', () => {
    render(
      <Providers client={clientWith(() => REPLY).client}>
        <MyWordsScreen onBack={jest.fn()} />
      </Providers>,
    );
    expect(screen.queryByRole('button', { name: 'Collection' })).not.toBeInTheDocument();
  });

  it('shows the level, every word with its rarity, filters them and saves one to My words', async () => {
    signIn();
    const user = userEvent.setup();
    const toggle = jest.fn();
    const saved: SavedWords = { words: ['rot'], isSaved: (word) => word === 'rot', toggle, remove: jest.fn() };
    render(
      <Providers client={clientWith(() => REPLY).client} saved={saved}>
        <MyWordsScreen onBack={jest.fn()} />
      </Providers>,
    );
    await user.click(screen.getByRole('button', { name: 'Collection' }));
    const list = await screen.findByRole('list', { name: 'Collected words' });
    expect(screen.getByTestId('collector-level')).toHaveTextContent('Collector level 0 · 2 words');
    expect(screen.getByText('48 more words to level 1')).toBeInTheDocument();
    expect(within(list).getAllByRole('listitem').map((item) => item.querySelector('strong')?.textContent)).toEqual(['trouble', 'rot']);
    expect(within(list).getByText('Rare')).toBeInTheDocument();
    expect(within(list).getByText('Common')).toBeInTheDocument();
    expect(within(list).getByText('· гниль')).toBeInTheDocument();
    expect(within(list).getByText('found 3 times')).toBeInTheDocument();
    expect(screen.queryByText(/kept only until you close this tab/)).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Sort'), 'A to Z');
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('rot');
    await user.selectOptions(screen.getByLabelText('Length'), '7+ letters');
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    await user.selectOptions(screen.getByLabelText('Length'), 'Any');
    await user.type(screen.getByLabelText('Search'), 'zz');
    expect(screen.getByText('No collected word matches.')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Search'));

    expect(screen.getByRole('button', { name: 'Save rot to My words' })).toHaveTextContent('Saved');
    await user.click(screen.getByRole('button', { name: 'Save trouble to My words' }));
    expect(toggle).toHaveBeenCalledWith('trouble');
    await user.click(screen.getByRole('button', { name: 'Saved' }));
    expect(screen.getByText(/kept only until you close this tab/)).toBeInTheDocument();
  });

  it('says when the collection is empty, and when it can’t be read', async () => {
    signIn();
    const user = userEvent.setup();
    const empty = render(
      <Providers client={clientWith(() => ({ collectors: 0, words: [] })).client}>
        <MyWordsScreen onBack={jest.fn()} />
      </Providers>,
    );
    await user.click(screen.getByRole('button', { name: 'Collection' }));
    expect(await screen.findByText(/Your collection is empty/)).toBeInTheDocument();
    expect(screen.getByText('Collector level 0 · 0 words')).toBeInTheDocument();
    empty.unmount();
    render(
      <Providers client={clientWith(() => new Error('offline')).client}>
        <MyWordsScreen onBack={jest.fn()} />
      </Providers>,
    );
    await user.click(screen.getByRole('button', { name: 'Collection' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your collection.');
  });

  it('shows the top level once reached', async () => {
    signIn();
    const words = Array.from({ length: 2500 }, (_, index) => ({ word: `w${String.fromCharCode(97 + (index % 26))}`, first: '2026-12-01', times: 1, players: 1, uk: null }));
    render(
      <Providers client={clientWith(() => ({ collectors: 1, words })).client}>
        <MyWordsScreen onBack={jest.fn()} />
      </Providers>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Collection' }));
    expect(await screen.findByText(/Top level reached/)).toBeInTheDocument();
  });
});

describe('useNewWords', () => {
  it('counts a round’s new words once, then counts them as collected', async () => {
    signIn();
    const { client } = clientWith(() => REPLY);
    const wrapper = ({ children }: { children: ReactNode }) => <Providers client={client}>{children}</Providers>;
    const { result, rerender } = renderHook(({ counted, words }) => useNewWords(counted, words), {
      wrapper,
      initialProps: { counted: false, words: [] as string[] },
    });
    expect(result.current).toBeNull();
    rerender({ counted: true, words: ['rot', 'tub', 'blue'] });
    await waitFor(() => expect(result.current).toBe(2));
    rerender({ counted: false, words: [] });
    expect(result.current).toBeNull();
    rerender({ counted: true, words: ['tub', 'bolt'] });
    await waitFor(() => expect(result.current).toBe(1));
  });

  it('is null signed out', () => {
    const { result } = renderHook(() => useNewWords(true, ['rot']), {
      wrapper: ({ children }) => <Providers client={null}>{children}</Providers>,
    });
    expect(result.current).toBeNull();
  });
});
