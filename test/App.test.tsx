import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '../src/App';

const renderAt = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

describe('the home page', () => {
  it('shows the Ukrainian intro and cards linking to the game routes by default', () => {
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'Вчи англійську, граючи' })).toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: /Грати/ });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('href', '/word-builder');
    expect(links[0]).toHaveTextContent('Word Builder');
    expect(links[1]).toHaveAttribute('href', '/typing-speed-test');
    expect(links[1]).toHaveTextContent('Typing Speed Test');
    expect(document.documentElement.lang).toBe('uk');
  });

  it('switches to English', async () => {
    renderAt();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Мова' }), 'en');
    expect(screen.getByRole('heading', { level: 1, name: 'Learn English by playing' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(JSON.parse(sessionStorage.getItem('lexiplay:settings') ?? '{}')).toMatchObject({ language: 'en' });
  });

  it('toggles the theme', async () => {
    renderAt();
    expect(document.documentElement.dataset['theme']).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Увімкнути світлу тему' }));
    expect(document.documentElement.dataset['theme']).toBe('light');
    await userEvent.click(screen.getByRole('button', { name: 'Увімкнути темну тему' }));
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  it('restores the settings saved in the session', () => {
    sessionStorage.setItem('lexiplay:settings', JSON.stringify({ theme: 'light', language: 'en' }));
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'Learn English by playing' })).toBeInTheDocument();
    expect(document.documentElement.dataset['theme']).toBe('light');
  });
});

describe('routing', () => {
  it('opens a game from its card and goes back home from the game page', async () => {
    renderAt();
    await userEvent.click(screen.getAllByRole('link', { name: /Грати/ })[1] as HTMLElement);
    expect(screen.getByRole('heading', { level: 1, name: 'Typing Speed Test' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Відкрити гру' })).toHaveAttribute('href', 'https://samborvadym.github.io/typing-speed-test/');
    await userEvent.click(screen.getByRole('link', { name: '← Усі ігри' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Вчи англійську, граючи' })).toBeInTheDocument();
  });

  it('opens a game that has moved in from its route, with a back link', async () => {
    renderAt('/word-builder');
    expect(screen.getByText('Завантажуємо гру…')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: 'Word Builder' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Усі ігри' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Старт' })).toBeInTheDocument();
  });

  it('shows a stand-in with a link for a game that has not moved in yet', () => {
    renderAt('/typing-speed-test');
    expect(screen.getByRole('heading', { level: 1, name: 'Typing Speed Test' })).toBeInTheDocument();
  });

  it('shows a page for an unknown route, with a way home', async () => {
    renderAt('/nope');
    expect(screen.getByRole('heading', { level: 1, name: 'Сторінку не знайдено' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'На головну' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Вчи англійську, граючи' })).toBeInTheDocument();
  });

  it('the logo leads home', async () => {
    renderAt('/word-builder');
    await userEvent.click(screen.getByRole('link', { name: 'Lexiplay, головна' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Вчи англійську, граючи' })).toBeInTheDocument();
  });
});
