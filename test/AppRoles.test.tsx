import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '../src/App';
import { fakeSupabase } from './mocks/fakeSupabase';

const user = { id: 'u1', email: 'olena@example.com' };

const renderApp = (profile: Record<string, unknown>, path = '/') => {
  const fake = fakeSupabase({ session: { user }, profile: { english_level: 'beginner', ui_language: 'uk', nickname: 'Olena', ...profile } });
  render(
    <MemoryRouter initialEntries={[path]}>
      <App client={fake.client} />
    </MemoryRouter>,
  );
  return fake;
};

const refuseOnce = (fake: ReturnType<typeof fakeSupabase>) =>
  fake.from.mockImplementationOnce(
    () => ({ update: () => ({ eq: async () => ({ error: { message: 'no' } }) }) }) as unknown as ReturnType<typeof fake.from>,
  );

describe('role', () => {
  it('asks an account without a role once, and saves the answer', async () => {
    const fake = renderApp({ role: null });
    const question = await screen.findByRole('dialog', { name: 'Одне коротке питання' });
    await userEvent.click(screen.getByRole('button', { name: /Я викладаю/ }));
    await waitFor(() => expect(fake.updates).toEqual([{ role: 'teacher' }]));
    expect(question).not.toBeInTheDocument();
  });

  it('keeps the default when the question is closed, and says when saving failed', async () => {
    const fake = renderApp({ role: null });
    await screen.findByRole('dialog', { name: 'Одне коротке питання' });
    refuseOnce(fake);
    await userEvent.click(screen.getByRole('button', { name: /Хочу навчатися/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося зберегти роль');

    await userEvent.click(screen.getByRole('button', { name: 'Закрити' }));
    await waitFor(() => expect(fake.updates).toEqual([{ role: 'student' }]));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not ask an account that has a role, or when roles are not set up yet', async () => {
    renderApp({ role: 'student' });
    expect(await screen.findByRole('link', { name: /Твій профіль/ })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows and changes the role on the profile page', async () => {
    const fake = renderApp({ role: 'student' }, '/profile');
    const section = await screen.findByRole('region', { name: 'Роль' });
    expect(screen.getByRole('radio', { name: /Хочу навчатися/ })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: /Я викладаю/ }));
    await waitFor(() => expect(fake.updates).toEqual([{ role: 'teacher' }]));
    expect(screen.getByRole('radio', { name: /Я викладаю/ })).toBeChecked();
    expect(section).toHaveTextContent('Збережено в акаунті.');

    refuseOnce(fake);
    await userEvent.click(screen.getByRole('radio', { name: /Хочу навчатися/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося зберегти роль');
    expect(screen.getByRole('radio', { name: /Я викладаю/ })).toBeChecked();
  });
});
