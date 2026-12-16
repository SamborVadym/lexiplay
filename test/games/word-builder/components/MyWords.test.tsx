import { render, screen, waitFor } from '@testing-library/react';
import { useRoundsStore } from '../../../../src/games/word-builder/store/roundsStore';
import userEvent from '@testing-library/user-event';
import { MissedWords } from '../../../../src/games/word-builder/components/MissedWords';
import { MyWordsButton } from '../../../../src/games/word-builder/components/MyWordsButton';
import { MyWordsScreen } from '../../../../src/games/word-builder/components/MyWordsScreen';
import { SavedWordsContext, type SavedWords } from '../../../../src/games/word-builder/hooks/useSavedWords';

const store = (words: string[], overrides: Partial<SavedWords> = {}): SavedWords => ({
  words,
  isSaved: (word) => words.includes(word),
  toggle: jest.fn(),
  remove: jest.fn(),
  ...overrides,
});

describe('MyWordsButton', () => {
  const OPEN = 'Open the words you saved, to revise them';

  it('shows how many words are saved, says what it does and opens the page', async () => {
    const onClick = jest.fn();
    render(<MyWordsButton count={3} disabled={false} onClick={onClick} />);
    expect(screen.getByTestId('saved-count')).toHaveTextContent('3');
    expect(screen.getByRole('button', { name: OPEN })).toHaveAttribute('title', OPEN);
    await userEvent.click(screen.getByRole('button', { name: OPEN }));
    expect(onClick).toHaveBeenCalled();
  });

  it('is hidden while nothing is saved, unless the page is open', () => {
    const { rerender } = render(<MyWordsButton count={0} disabled={false} onClick={jest.fn()} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<MyWordsButton count={0} disabled={false} open onClick={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Close your saved words' })).toBeInTheDocument();
  });

  it('says when it is open and when it is disabled', () => {
    const { rerender } = render(<MyWordsButton count={2} disabled={false} open onClick={jest.fn()} />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAttribute('title', 'Close your saved words');
    rerender(<MyWordsButton count={2} disabled onClick={jest.fn()} />);
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('title', 'Finish the round to open your saved words');
    rerender(<MyWordsButton count={2} disabled={false} onClick={jest.fn()} />);
    expect(button).toHaveAttribute('title', OPEN);
  });
});

describe('MyWordsScreen', () => {
  it('says what to do when nothing is saved', () => {
    render(
      <SavedWordsContext value={store([])}>
        <MyWordsScreen onBack={jest.fn()} />
      </SavedWordsContext>,
    );
    expect(screen.getByText(/Nothing saved yet/)).toBeInTheDocument();
  });

  it('lists saved words with their Ukrainian translation, removes one and goes back', async () => {
    useRoundsStore.getState().keep({ bigWord: 'seeded', answers: [], translations: { kitchen: 'кухня', earth: 'Земля' } });
    const user = userEvent.setup();
    const saved = store(['kitchen', 'earth']);
    const onBack = jest.fn();
    render(
      <SavedWordsContext value={saved}>
        <MyWordsScreen onBack={onBack} />
      </SavedWordsContext>,
    );
    const list = screen.getByRole('list', { name: 'Saved words' });
    await waitFor(() => expect(list).toHaveTextContent('кухня'));
    await waitFor(() => expect(list).toHaveTextContent('Земля'));
    await user.click(screen.getByRole('button', { name: 'Remove earth' }));
    expect(saved.remove).toHaveBeenCalledWith('earth');
    await user.click(screen.getByRole('button', { name: 'Back to the game' }));
    expect(onBack).toHaveBeenCalled();
  });
});

describe('MissedWords save button', () => {
  it('saves a word and shows when it is saved', async () => {
    const user = userEvent.setup();
    const saved = store(['earth']);
    render(
      <SavedWordsContext value={saved}>
        <MissedWords words={['heater', 'earth']} more={0} />
      </SavedWordsContext>,
    );
    await user.click(screen.getByRole('button', { name: 'Save heater' }));
    expect(saved.toggle).toHaveBeenCalledWith('heater');
    const unsave = screen.getByRole('button', { name: 'Unsave earth' });
    expect(unsave).toHaveAttribute('aria-pressed', 'true');
    expect(unsave).toHaveTextContent('Saved');
  });
});
