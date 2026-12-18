import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '../../src/App';
import { fakeSupabase } from '../mocks/fakeSupabase';

const user = { id: 'u1', email: 'olena@example.com' };

const openProfile = async (profile: Record<string, unknown> = {}) => {
  const fake = fakeSupabase({ session: { user }, profile: { english_level: 'beginner', ui_language: 'uk', ...profile } });
  render(
    <MemoryRouter initialEntries={['/profile']}>
      <App client={fake.client} />
    </MemoryRouter>,
  );
  expect(await screen.findByRole('region', { name: 'Ім’я та нікнейм' })).toBeInTheDocument();
  return fake;
};

const header = () => screen.getByRole('link', { name: 'Твій профіль (olena@example.com)' });
const preview = () => screen.getByText('Інші гравці побачать:').closest('p');
const save = () => userEvent.click(screen.getByRole('button', { name: 'Зберегти' }));

describe('name and nickname', () => {
  it('shows "Player" to others until a name is set, then the first name, then the nickname', async () => {
    const fake = await openProfile();
    expect(preview()).toHaveTextContent('Гравець');
    expect(header()).toHaveTextContent('O');

    await userEvent.type(screen.getByLabelText('Ім’я'), '  Olena ');
    await userEvent.type(screen.getByLabelText('Прізвище (необов’язково)'), 'Kovalenko');
    expect(preview()).toHaveTextContent('Olena');
    expect(preview()).not.toHaveTextContent('Kovalenko');

    await userEvent.type(screen.getByLabelText('Нікнейм'), 'Їжачок');
    expect(preview()).toHaveTextContent('Їжачок');
    await save();
    expect(await screen.findByText('Збережено в акаунті.')).toBeInTheDocument();
    expect(fake.updates).toContainEqual({ first_name: 'Olena', last_name: 'Kovalenko', nickname: 'Їжачок' });
    expect(screen.getByLabelText('Ім’я')).toHaveValue('Olena');
    // Initials in the header follow the public name.
    expect(header()).toHaveTextContent('Ї');

    await userEvent.type(screen.getByLabelText('Нікнейм'), '1');
    expect(screen.queryByText('Збережено в акаунті.')).not.toBeInTheDocument();
  });

  it('still opens the name form, empty, when the profile cannot be read', async () => {
    const fake = fakeSupabase({ session: { user }, profileError: true });
    render(
      <MemoryRouter initialEntries={['/profile']}>
        <App client={fake.client} />
      </MemoryRouter>,
    );
    expect(await screen.findByLabelText('Нікнейм')).toHaveValue('');
  });

  it('loads saved values into the form', async () => {
    await openProfile({ first_name: 'Olena', nickname: 'olena_k' });
    await waitFor(() => expect(screen.getByLabelText('Нікнейм')).toHaveValue('olena_k'));
    expect(screen.getByLabelText('Ім’я')).toHaveValue('Olena');
    expect(preview()).toHaveTextContent('olena_k');
  });

  it('checks the nickname before saving', async () => {
    const fake = await openProfile();
    await userEvent.type(screen.getByLabelText('Нікнейм'), 'ok');
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('від 3 до 20 символів');
    await userEvent.type(screen.getByLabelText('Нікнейм'), ' k');
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('лише літери, цифри');
    const nickname = screen.getByLabelText('Нікнейм');
    expect(nickname).toHaveAttribute('aria-invalid', 'true');
    expect(nickname).toHaveAccessibleDescription(/It must be unique|Має бути унікальним|унікальн.*лише літери, цифри/s);
    expect(screen.getByLabelText('Ім’я')).toHaveAttribute('aria-invalid', 'false');

    await userEvent.clear(nickname);
    await userEvent.type(nickname, 'Admin');
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('зарезервовано');

    await userEvent.clear(nickname);
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('Обери нікнейм.');

    await userEvent.type(nickname, 'Olena_K');
    await userEvent.type(screen.getByLabelText('Ім’я'), 'Olena 😀');
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('лише літери, пробіли, апострофи й дефіси');
    expect(screen.getByLabelText('Ім’я')).toHaveAttribute('aria-invalid', 'true');
    expect(fake.updates).toEqual([]);
  });

  it('says when the nickname is taken or saving failed', async () => {
    const fake = await openProfile();
    const refuse = (code?: string) =>
      fake.from.mockImplementationOnce(
        () => ({ update: () => ({ eq: async () => ({ error: { code, message: 'no' } }) }) }) as unknown as ReturnType<typeof fake.from>,
      );
    await userEvent.type(screen.getByLabelText('Нікнейм'), 'olena');
    refuse('23505');
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('уже зайнятий');
    expect(screen.getByLabelText('Нікнейм')).toHaveAttribute('aria-invalid', 'true');
    refuse('23514');
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('Деякі значення недопустимі');
    refuse();
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося зберегти');
  });
});
