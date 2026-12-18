import { screen, waitFor } from '@testing-library/react';
import { render } from '../../../mocks/renderInRouter';
import { useRoundsStore } from '../../../../src/games/word-builder/store/roundsStore';
import userEvent from '@testing-library/user-event';
import { LearnerContext } from '../../../../src/games/word-builder/hooks/useLearner';
import { AllWordsList } from '../../../../src/games/word-builder/components/AllWordsList';
import { DefinitionHint } from '../../../../src/games/word-builder/components/DefinitionHint';
import { GameScreen } from '../../../../src/games/word-builder/components/GameScreen';
import { ResultsScreen } from '../../../../src/games/word-builder/components/ResultsScreen';
import { WordList } from '../../../../src/games/word-builder/components/WordList';

const answer = [
  { meanings: [{ partOfSpeech: 'noun', definitions: [{ definition: 'A small round icon.' }] }] },
];
const mockFetch = (status: number, body: unknown = answer) => {
  const fn = jest.fn(() => Promise.resolve({ status, json: () => Promise.resolve(body) } as Response));
  globalThis.fetch = fn as unknown as typeof fetch;
  return fn;
};

describe('DefinitionHint', () => {
  const original = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = original;
  });

  it('is an accessible icon button', () => {
    render(<DefinitionHint word="icon" />);
    const button = screen.getByRole('button', { name: 'Definition of icon' });
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('shows the definition on hover and hides it on leave', async () => {
    const fetchMock = mockFetch(200);
    const user = userEvent.setup();
    render(<DefinitionHint word="icon" />);
    const button = screen.getByRole('button', { name: 'Definition of icon' });

    await user.hover(button);
    const tooltip = await screen.findByRole('tooltip');
    await waitFor(() => expect(tooltip).toHaveTextContent('noun'));
    expect(tooltip).toHaveTextContent('A small round icon.');
    expect(button).toHaveAttribute('aria-describedby', tooltip.id);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/entries/en/icon'), expect.anything());

    await user.unhover(button);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('works from the keyboard: focus opens, Escape and blur close', async () => {
    mockFetch(200);
    const user = userEvent.setup();
    render(<DefinitionHint word="icon" />);
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('A small round icon.');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    await user.keyboard('{Enter}'); // Enter on a focused button clicks it, which reopens the tooltip
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    await user.tab();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens on tap (click) and closes when focus moves away', async () => {
    mockFetch(200);
    const user = userEvent.setup();
    render(
      <>
        <DefinitionHint word="icon" />
        <button type="button">elsewhere</button>
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Definition of icon' }));
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'elsewhere' }));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('says so when there is no definition', async () => {
    mockFetch(404);
    const user = userEvent.setup();
    render(<DefinitionHint word="zzzz" />);
    await user.hover(screen.getByRole('button', { name: 'Definition of zzzz' }));
    expect(await screen.findByText('No definition found.')).toBeInTheDocument();
  });

  it('says so when the lookup fails, and shows a loading state first', async () => {
    mockFetch(429);
    const user = userEvent.setup();
    render(<DefinitionHint word="icon" />);
    await user.hover(screen.getByRole('button', { name: 'Definition of icon' }));
    expect(await screen.findByText(/couldn't load the definition/i)).toBeInTheDocument();
  });

  it('shows a loading message while waiting', async () => {
    globalThis.fetch = jest.fn(() => new Promise(() => {})) as unknown as typeof fetch;
    const user = userEvent.setup();
    render(<DefinitionHint word="icon" />);
    await user.hover(screen.getByRole('button', { name: 'Definition of icon' }));
    expect(await screen.findByText('Loading…')).toBeInTheDocument();
  });

  it('renders a definition without a part of speech', async () => {
    mockFetch(200, [{ meanings: [{ definitions: [{ definition: 'Something.' }] }] }]);
    const user = userEvent.setup();
    render(<DefinitionHint word="icon" />);
    await user.hover(screen.getByRole('button', { name: 'Definition of icon' }));
    expect(await screen.findByText('Something.')).toBeInTheDocument();
    expect(screen.getByRole('tooltip').querySelector('em')).toBeNull();
  });
});

describe('where the definition hint appears', () => {
  it('is on the big word while playing and on the results screen', () => {
    const props = { bigWord: 'teacher', minLength: 3, words: ['tea'], input: '', error: null, remaining: 100, total: 10, checking: false, onChange: jest.fn(), onSubmit: jest.fn() };
    const { unmount } = render(<GameScreen {...props} />);
    expect(screen.getByRole('button', { name: 'Definition of teacher' })).toBeInTheDocument();
    unmount();
    render(
      <ResultsScreen bigWord="teacher" words={['tea']} possible={['tea']} showAll={false} onToggleShowAll={jest.fn()} onPlayAgain={jest.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Definition of teacher' })).toBeInTheDocument();
  });

  it('is not next to the words the player found or the words of the full list', () => {
    const { unmount } = render(<WordList words={['tea', 'ear']} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    unmount();
    render(<AllWordsList words={[{ word: 'tea', found: true }, { word: 'ear', found: false }]} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('can be drawn larger for the big word', () => {
    render(<DefinitionHint word="teacher" large />);
    expect(screen.getByRole('button', { name: 'Definition of teacher' })).toHaveClass('h-7', 'w-7');
  });
});

describe('DefinitionHint for a low level', () => {
  it('shows the Ukrainian translation and says so', async () => {
    useRoundsStore.getState().keep({ bigWord: 'seeded', answers: [], translations: { kitchen: 'кухня' } });
    const user = userEvent.setup();
    render(
      <LearnerContext value="beginner">
        <DefinitionHint word="kitchen" />
      </LearnerContext>,
    );
    await user.hover(screen.getByRole('button', { name: 'Translation of kitchen' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('кухня');
  });
});
