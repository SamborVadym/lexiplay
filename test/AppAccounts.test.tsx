import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { App } from '../src/App';
import { fakeSupabase } from './mocks/fakeSupabase';

const renderApp = (props: ComponentProps<typeof App> = {}) =>
  render(
    <MemoryRouter>
      <App {...props} />
    </MemoryRouter>,
  );

const user = { id: 'u1', email: 'olena@example.com' };

describe('accounts', () => {
  it('has no sign-in where Supabase is not configured', () => {
    renderApp();
    expect(screen.queryByRole('button', { name: 'Увійти' })).not.toBeInTheDocument();
  });

  it('signs in with email and password, then takes over the profile', async () => {
    const fake = fakeSupabase({ profile: { english_level: null, ui_language: 'en' } });
    renderApp({ client: fake.client });
    await userEvent.click(await screen.findByRole('button', { name: 'Увійти' }));

    const dialog = screen.getByRole('dialog', { name: 'Вхід у Lexiplay' });
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Продовжити з Google' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Email'), ' olena@example.com ');
    await userEvent.type(screen.getByLabelText('Пароль'), 'secret1');
    await userEvent.click(screen.getAllByRole('button', { name: 'Увійти' }).at(-1) as HTMLElement);
    expect(fake.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'olena@example.com', password: 'secret1' });
    expect(dialog).not.toBeInTheDocument();

    act(() => fake.emit('SIGNED_IN', { user }));
    // The profile's language wins; its missing level is filled from this device.
    expect(await screen.findByRole('heading', { level: 1, name: 'Learn English by playing' })).toBeInTheDocument();
    await waitFor(() => expect(fake.updates).toEqual([{ english_level: 'intermediate' }]));

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'uk');
    await waitFor(() => expect(fake.updates).toContainEqual({ ui_language: 'uk' }));
  });

  it('changes the level and signs out in the account dialog', async () => {
    const fake = fakeSupabase({ session: { user }, profile: { english_level: 'beginner', ui_language: 'uk' } });
    renderApp({ client: fake.client });
    await userEvent.click(await screen.findByRole('button', { name: 'Твій акаунт (olena@example.com)' }));

    expect(screen.getByText('Ти увійшов як olena@example.com')).toBeInTheDocument();
    const level = screen.getByRole('combobox', { name: 'Твій рівень англійської' });
    await waitFor(() => expect(level).toHaveValue('beginner'));
    await userEvent.selectOptions(level, 'advanced');
    await waitFor(() => expect(fake.updates).toEqual([{ english_level: 'advanced' }]));
    expect(JSON.parse(sessionStorage.getItem('lexiplay:settings') ?? '{}')).toMatchObject({ level: 'advanced' });

    await userEvent.click(screen.getByRole('button', { name: 'Вийти' }));
    expect(fake.auth.signOut).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Увійти' })).toBeInTheDocument();
  });

  it('creates an account and asks to confirm the email', async () => {
    const fake = fakeSupabase();
    renderApp({ client: fake.client });
    await userEvent.click(await screen.findByRole('button', { name: 'Увійти' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ще немає акаунта? Створи його' }));
    expect(screen.getByRole('dialog', { name: 'Створення акаунта' })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Email'), 'new@example.com');
    await userEvent.type(screen.getByLabelText('Пароль'), 'secret1');
    await userEvent.click(screen.getByRole('button', { name: 'Створити акаунт' }));
    expect(fake.auth.signUp).toHaveBeenCalledWith({
      email: 'new@example.com',
      password: 'secret1',
      options: { emailRedirectTo: 'http://localhost/' },
    });
    expect(await screen.findByText(/Майже готово/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Вже маєш акаунт? Увійди' }));
    expect(screen.queryByText(/Майже готово/)).not.toBeInTheDocument();
  });

  it('shows why signing in failed', async () => {
    const fake = fakeSupabase();
    fake.auth.signInWithPassword.mockResolvedValueOnce({ error: { code: 'invalid_credentials', message: 'no' } });
    renderApp({ client: fake.client });
    await userEvent.click(await screen.findByRole('button', { name: 'Увійти' }));
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.c');
    await userEvent.type(screen.getByLabelText('Пароль'), 'wrong12');
    fireEvent.submit(screen.getByLabelText('Email').closest('form') as HTMLFormElement);
    expect(await screen.findByRole('alert')).toHaveTextContent('Неправильний email або пароль.');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('goes to Google when it is enabled, and reports a failure', async () => {
    const fake = fakeSupabase();
    fake.auth.signInWithOAuth.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: { message: 'x' } });
    renderApp({ client: fake.client, google: true });
    await userEvent.click(await screen.findByRole('button', { name: 'Увійти' }));
    const google = screen.getByRole('button', { name: 'Продовжити з Google' });
    await userEvent.click(google);
    expect(fake.auth.signInWithOAuth).toHaveBeenCalledWith({ provider: 'google', options: { redirectTo: 'http://localhost/' } });
    expect(google).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a Google failure', async () => {
    const fake = fakeSupabase();
    fake.auth.signInWithOAuth.mockResolvedValueOnce({ error: { message: 'provider is not enabled' } });
    renderApp({ client: fake.client, google: true });
    await userEvent.click(await screen.findByRole('button', { name: 'Увійти' }));
    await userEvent.click(screen.getByRole('button', { name: 'Продовжити з Google' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Щось пішло не так');
    expect(screen.getByRole('button', { name: 'Продовжити з Google' })).toBeEnabled();
  });

  it('closes the dialog with the close button or Esc, and hides it once signed in elsewhere', async () => {
    const fake = fakeSupabase();
    const showModal = jest.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.showModal = showModal;
    try {
      renderApp({ client: fake.client });
      const signIn = await screen.findByRole('button', { name: 'Увійти' });
      await userEvent.click(signIn);
      expect(showModal).toHaveBeenCalled();
      await userEvent.click(screen.getByRole('button', { name: 'Закрити' }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(signIn).toHaveFocus();

      await userEvent.click(signIn);
      fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      await userEvent.click(signIn);
      act(() => fake.emit('SIGNED_IN', { user }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    } finally {
      delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).showModal;
    }
  });

  it('shows a placeholder while the session is loading, and an icon for an account without email', async () => {
    const fake = fakeSupabase({ session: { user: { id: 'u2' } }, profileError: true });
    renderApp({ client: fake.client });
    expect(screen.queryByRole('button', { name: 'Увійти' })).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Твій акаунт ()' })).toHaveTextContent('👤');
    expect(fake.updates).toEqual([]);
  });
});
