import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { GameCard } from '../../src/components/GameCard';
import type { GameEntry } from '../../src/data/games';
import { GAMES } from '../../src/data/games';

const renderCard = (load: () => Promise<{ default: () => null }>) => {
  const game = { ...GAMES[0], load } as unknown as GameEntry;
  render(
    <MemoryRouter>
      <GameCard game={game} />
    </MemoryRouter>,
  );
};

describe('GameCard', () => {
  it('starts loading the game on hover', async () => {
    const load = jest.fn(() => Promise.resolve({ default: () => null }));
    renderCard(load);
    await userEvent.hover(screen.getByRole('link'));
    expect(load).toHaveBeenCalled();
  });

  it('starts loading the game on keyboard focus', async () => {
    const load = jest.fn(() => Promise.resolve({ default: () => null }));
    renderCard(load);
    await userEvent.tab();
    expect(screen.getByRole('link')).toHaveFocus();
    expect(load).toHaveBeenCalled();
  });
});
