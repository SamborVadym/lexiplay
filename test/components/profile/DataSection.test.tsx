import type { SupabaseClient } from '@supabase/supabase-js';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '../../../src/App';
import { useAppStore } from '../../../src/store/appStore';
import { fakeSupabase } from '../../mocks/fakeSupabase';
import { ROUND } from '../../mocks/results';

const user = { id: 'u1', email: 'olena@example.com' };

const setup = async ({ rpcError = false, profile = {} as Record<string, unknown> } = {}) => {
  const fake = fakeSupabase({
    session: { user },
    profile: { id: 'u1', english_level: 'beginner', ui_language: 'en', preferences: {}, show_on_leaderboards: true, ...profile },
    tables: { word_builder_rounds: [{ client_id: 'r1' }], typing_tests: [], saved_words: [{ word: 'trouble' }] },
  });
  const rpc = jest.fn(async () => (rpcError ? { data: null, error: { message: 'no' } } : { data: null, error: null }));
  const client = { ...fake.client, rpc } as unknown as SupabaseClient;
  render(
    <MemoryRouter initialEntries={['/profile']}>
      <App client={client} />
    </MemoryRouter>,
  );
  const section = await screen.findByRole('region', { name: 'Your data' });
  return { fake, rpc, section };
};

describe('the "Your data" section', () => {
  beforeEach(() => {
    URL.createObjectURL = jest.fn(() => 'blob:data');
    URL.revokeObjectURL = jest.fn();
  });

  it('hides you from leaderboards and shows your first name, saving both', async () => {
    const { fake, section } = await setup();
    await userEvent.click(within(section).getByLabelText('Show me on leaderboards'));
    await waitFor(() => expect(within(section).getByLabelText('Show me on leaderboards')).not.toBeChecked());
    expect(fake.updates).toContainEqual({ show_on_leaderboards: false });
    await userEvent.click(within(section).getByLabelText('Show my first name when I have no nickname'));
    await waitFor(() => expect(within(section).getByLabelText('Show my first name when I have no nickname')).toBeChecked());
    expect(fake.updates).toContainEqual({ preferences: expect.objectContaining({ publicFirstName: true }) });
  });

  it('downloads everything as one file', async () => {
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const { section } = await setup();
    await userEvent.click(within(section).getByRole('button', { name: 'Download data (JSON)' }));
    expect(await within(section).findByText('Your data was downloaded.')).toBeInTheDocument();
    expect(click).toHaveBeenCalledTimes(1);
    const blob = (URL.createObjectURL as jest.Mock).mock.calls[0][0] as Blob;
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(blob);
    });
    expect(JSON.parse(text)).toMatchObject({
      email: 'olena@example.com',
      profile: { english_level: 'beginner' },
      wordBuilderRounds: [{ client_id: 'r1' }],
      typingTests: [],
      savedWords: [{ word: 'trouble' }],
    });
    click.mockRestore();
  });

  it('downloads a readable PDF report next to the JSON file', async () => {
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const { section } = await setup();
    await userEvent.click(within(section).getByRole('button', { name: 'Download report (PDF)' }));
    expect(await within(section).findByText('Your data was downloaded.')).toBeInTheDocument();
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toMatch(/^sokeeable-report-\d{4}-\d{2}-\d{2}\.pdf$/);
    const blob = (URL.createObjectURL as jest.Mock).mock.calls[0][0] as Blob;
    expect(blob.type).toBe('application/pdf');
    click.mockRestore();
  });

  it('deletes your results after a second click, and can be cancelled', async () => {
    const { rpc, section } = await setup();
    useAppStore.getState().setRounds([ROUND]);
    await userEvent.click(within(section).getByRole('button', { name: 'Delete my results' }));
    expect(within(section).getByRole('alertdialog')).toHaveTextContent('Delete all your rounds');
    await userEvent.click(within(section).getByRole('button', { name: 'Cancel' }));
    expect(within(section).queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalledWith('delete_my_results');

    await userEvent.click(within(section).getByRole('button', { name: 'Delete my results' }));
    await userEvent.click(within(section).getByRole('button', { name: 'Yes, delete' }));
    expect(await within(section).findByText('Your results were deleted.')).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('delete_my_results');
    expect(useAppStore.getState().rounds).toEqual([]);
  });

  it('deletes the account with its photos, then signs out and goes home', async () => {
    const { fake, rpc, section } = await setup();
    fake.bucket.list.mockResolvedValueOnce({ data: [{ name: 'a.webp' }, { name: 'b.webp' }], error: null });
    await userEvent.click(within(section).getByRole('button', { name: 'Delete my account' }));
    expect(within(section).getByRole('alertdialog')).toHaveTextContent('Delete your account');
    await userEvent.click(within(section).getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(fake.auth.signOut).toHaveBeenCalled());
    expect(fake.bucket.remove).toHaveBeenCalledWith(['u1/a.webp', 'u1/b.webp']);
    expect(rpc).toHaveBeenCalledWith('delete_my_account');
    expect(await screen.findByRole('heading', { level: 1, name: 'Learn English by playing' })).toBeInTheDocument();
  });

  it('says when something fails, and keeps the account when its photos can’t be removed', async () => {
    const { fake, rpc, section } = await setup({ rpcError: true });
    await userEvent.click(within(section).getByRole('button', { name: 'Delete my results' }));
    await userEvent.click(within(section).getByRole('button', { name: 'Yes, delete' }));
    expect(await within(section).findByRole('alert')).toHaveTextContent('Could not delete.');

    fake.bucket.list.mockResolvedValueOnce({ data: null, error: { message: 'offline' } });
    await userEvent.click(within(section).getByRole('button', { name: 'Delete my account' }));
    await userEvent.click(within(section).getByRole('button', { name: 'Yes, delete' }));
    expect(await within(section).findByRole('alert')).toHaveTextContent('Could not delete.');
    expect(rpc).not.toHaveBeenCalledWith('delete_my_account');
    expect(fake.auth.signOut).not.toHaveBeenCalled();
  });
});
