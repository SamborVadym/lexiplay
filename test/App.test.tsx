import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';

describe('the home page', () => {
  it('shows the Ukrainian intro and the game cards by default', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Вчи англійську, граючи' })).toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: /Грати/ });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('href', 'https://samborvadym.github.io/word-builder/');
    expect(links[0]).toHaveTextContent('Word Builder');
    expect(links[1]).toHaveAttribute('href', 'https://samborvadym.github.io/typing-speed-test/');
    expect(links[1]).toHaveTextContent('Typing Speed Test');
    expect(document.documentElement.lang).toBe('uk');
  });

  it('switches to English', async () => {
    render(<App />);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Мова' }), 'en');
    expect(screen.getByRole('heading', { level: 1, name: 'Learn English by playing' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(JSON.parse(sessionStorage.getItem('lexiplay:settings') ?? '{}')).toMatchObject({ language: 'en' });
  });

  it('toggles the theme', async () => {
    render(<App />);
    expect(document.documentElement.dataset['theme']).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Увімкнути світлу тему' }));
    expect(document.documentElement.dataset['theme']).toBe('light');
    await userEvent.click(screen.getByRole('button', { name: 'Увімкнути темну тему' }));
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  it('restores the settings saved in the session', () => {
    sessionStorage.setItem('lexiplay:settings', JSON.stringify({ theme: 'light', language: 'en' }));
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Learn English by playing' })).toBeInTheDocument();
    expect(document.documentElement.dataset['theme']).toBe('light');
  });
});
