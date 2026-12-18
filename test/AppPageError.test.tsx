import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { App } from '../src/App';

// Like a tab opened before the site was updated: the old file of the game is gone from the server.
jest.mock('../src/games/word-builder', () => {
  throw new Error('Failed to fetch dynamically imported module: https://samborvadym.github.io/sokeeable/assets/word-builder-old.js');
});

describe('a page whose code fails to load', () => {
  let consoleError: jest.SpyInstance;
  beforeEach(() => {
    sessionStorage.clear();
    // React logs the caught error, and jsdom can't reload the page.
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => consoleError.mockRestore());

  it('shows a message under the header instead of a blank screen (“Start a new duel” after an update)', async () => {
    render(
      <MemoryRouter initialEntries={['/word-builder?play=duel']}>
        <App />
      </MemoryRouter>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Сторінка не завантажилася');
    expect(screen.getByRole('button', { name: 'Перезавантажити сторінку' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sokeeable, головна' })).toBeInTheDocument();
  });
});
