import type { SupabaseClient } from '@supabase/supabase-js';
import { recordResult, sendPending } from '../../src/lib/resultQueue';
import { saveResult, saveResults } from '../../src/lib/results';
import { addPending, readPending } from '../../src/utils/pendingResults';
import { ROUND, TEST } from '../mocks/results';

jest.mock('../../src/lib/results');
const save = jest.mocked(saveResults);
const saveOne = jest.mocked(saveResult);
const client = {} as SupabaseClient;
const round = { kind: 'word-builder', result: ROUND } as const;
const test = { kind: 'typing-test', result: TEST } as const;

describe('recording results', () => {
  beforeEach(() => {
    save.mockReset();
    saveOne.mockReset();
  });

  it('sends a result straight to the account when signed in', async () => {
    save.mockResolvedValue(true);
    await recordResult(client, true, round);
    expect(save).toHaveBeenCalledWith(client, [round], false);
    expect(readPending()).toEqual([]);
  });

  it('never writes a typing test live: only a checked run does, so it waits to be sent later', async () => {
    save.mockResolvedValue(true);
    await recordResult(client, true, test);
    expect(save).not.toHaveBeenCalled();
    expect(readPending()).toEqual([test]);
  });

  it('keeps it in the browser when signed out, without Supabase, or when sending fails', async () => {
    save.mockResolvedValue(false);
    await recordResult(client, false, round);
    await recordResult(null, true, test);
    expect(save).not.toHaveBeenCalled();
    await recordResult(client, true, { kind: 'typing-test', result: { ...TEST, clientId: 't-2' } });
    expect(readPending().map(({ result }) => result.clientId)).toEqual(['c-1', 't-1', 't-2']);
  });

  it('sends what waited as sent later, and keeps it when that fails', async () => {
    expect(await sendPending(client)).toBe(0);
    expect(save).not.toHaveBeenCalled();

    addPending(round);
    addPending(test);
    save.mockResolvedValueOnce(false);
    saveOne.mockResolvedValueOnce('offline');
    expect(await sendPending(client)).toBe(0);
    expect(readPending()).toHaveLength(2);

    save.mockResolvedValueOnce(true);
    expect(await sendPending(client)).toBe(2);
    expect(save).toHaveBeenLastCalledWith(client, [round, test], true);
    expect(readPending()).toEqual([]);
  });

  it('when the batch is refused, sends one by one: drops what the database will never take, keeps the rest', async () => {
    addPending(round);
    addPending(test);
    save.mockResolvedValue(false);
    saveOne.mockResolvedValueOnce('refused').mockResolvedValueOnce('saved');
    expect(await sendPending(client)).toBe(1);
    expect(readPending()).toEqual([]);
  });

  it('stops at the first result that cannot reach the database and keeps it and the ones after it', async () => {
    addPending(round);
    addPending(test);
    save.mockResolvedValue(false);
    saveOne.mockResolvedValueOnce('saved').mockResolvedValueOnce('offline');
    expect(await sendPending(client)).toBe(1);
    expect(readPending()).toEqual([test]);
  });
});
