import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '../src/App';
import { squareThumbnail } from '../src/lib/image';
import { fakeSupabase } from './mocks/fakeSupabase';

jest.mock('../src/lib/image', () => ({ squareThumbnail: jest.fn() }));
const thumbnail = jest.mocked(squareThumbnail);

const user = { id: 'u1', email: 'olena.k@example.com' };
const photo = (type = 'image/png', size = 2000) => new File([new Uint8Array(size)], 'me.png', { type });

const openAccount = async (profile: Record<string, unknown> = {}) => {
  const fake = fakeSupabase({ session: { user }, profile: { english_level: 'beginner', ui_language: 'uk', ...profile } });
  render(
    <MemoryRouter>
      <App client={fake.client} />
    </MemoryRouter>,
  );
  await userEvent.click(await screen.findByRole('link', { name: 'Твій профіль (olena.k@example.com)' }));
  await screen.findByRole('heading', { level: 1, name: 'Твій профіль' });
  return fake;
};

const fileInput = () => screen.getByLabelText(/фото/i, { selector: 'input' });
const headerButton = () => screen.getByRole('link', { name: 'Твій профіль (olena.k@example.com)' });

beforeEach(() => thumbnail.mockResolvedValue(new Blob(['x'], { type: 'image/webp' })));
afterEach(() => thumbnail.mockReset());

describe('profile photo', () => {
  it('shows initials until a photo is uploaded, then the photo everywhere', async () => {
    const fake = await openAccount();
    expect(headerButton()).toHaveTextContent('OK');
    expect(screen.queryByRole('button', { name: 'Видалити фото' })).not.toBeInTheDocument();

    await userEvent.upload(fileInput(), photo());
    expect(thumbnail).toHaveBeenCalled();
    await waitFor(() => expect(headerButton().querySelector('img')).toHaveAttribute('src', expect.stringMatching(/u1\/avatar-\d+\.webp$/)));
    expect(fake.bucket.upload).toHaveBeenCalled();
    expect(fake.updates).toContainEqual({ avatar_path: expect.stringMatching(/^u1\/avatar-\d+\.webp$/) });
    expect(screen.getByText('Змінити фото')).toBeInTheDocument();
  });

  it('replaces and removes an existing photo', async () => {
    const fake = await openAccount({ avatar_path: 'u1/avatar-1.webp' });
    await waitFor(() => expect(headerButton().querySelector('img')).toHaveAttribute('src', 'https://cdn.test/avatars/u1/avatar-1.webp'));

    await userEvent.upload(fileInput(), photo('image/jpeg'));
    await waitFor(() => expect(fake.bucket.remove).toHaveBeenCalledWith(['u1/avatar-1.webp']));

    await userEvent.click(screen.getByRole('button', { name: 'Видалити фото' }));
    await waitFor(() => expect(headerButton().querySelector('img')).toBeNull());
    expect(fake.updates).toContainEqual({ avatar_path: null });
    expect(screen.getByText('Завантажити фото')).toBeInTheDocument();
  });

  it('explains files that cannot be used, without uploading', async () => {
    const fake = await openAccount();
    await userEvent.upload(fileInput(), photo('application/pdf'), { applyAccept: false });
    expect(await screen.findByRole('alert')).toHaveTextContent('Це не фото');

    await userEvent.upload(fileInput(), photo('image/png', 11 * 1024 * 1024));
    expect(await screen.findByRole('alert')).toHaveTextContent('Фото завелике');

    thumbnail.mockRejectedValueOnce(new Error('cannot decode'));
    await userEvent.upload(fileInput(), photo());
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося відкрити це фото');
    expect(fake.bucket.upload).not.toHaveBeenCalled();
  });

  it('says when saving failed', async () => {
    const fake = await openAccount({ avatar_path: 'u1/avatar-1.webp' });
    fake.bucket.upload.mockResolvedValueOnce({ error: { message: 'too big' } });
    await userEvent.upload(fileInput(), photo());
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося зберегти фото');

    fake.from.mockImplementation(() => {
      throw new Error('offline');
    });
    await userEvent.click(screen.getByRole('button', { name: 'Видалити фото' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося зберегти фото');
  });

  it('ignores an empty pick', async () => {
    const fake = await openAccount();
    await userEvent.upload(fileInput(), []);
    expect(fake.bucket.upload).not.toHaveBeenCalled();
  });
});
