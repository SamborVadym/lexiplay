import type { SupabaseClient } from '@supabase/supabase-js';
import { act, renderHook } from '@testing-library/react';
import { useAccountData } from '../../src/hooks/useAccountData';
import { NO_IDENTITY, useAppStore } from '../../src/store/appStore';
import { makeReportPdf } from '../../src/lib/reportPdf';

jest.mock('../../src/lib/reportPdf', () => ({ makeReportPdf: jest.fn() }));

/** Every table reads as empty. */
const empty = {
  from: () => ({
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }), order: () => ({ range: async () => ({ data: [], error: null }) }) }),
  }),
} as unknown as SupabaseClient;

const ACCOUNT = { id: 'u1', email: 'olena@example.com' };

/** Every write and read fails. */
const failing = {
  from: () => ({
    update: () => ({ eq: async () => ({ error: { message: 'no' } }) }),
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: { message: 'no' } }) }), order: () => ({ range: async () => ({ data: null, error: { message: 'no' } }) }) }),
  }),
} as unknown as SupabaseClient;

describe('useAccountData', () => {
  beforeEach(() => {
    act(() => useAppStore.getState().setAuth('signedIn', ACCOUNT));
  });

  it('says when saving or collecting fails, and leaves the switches as they were', async () => {
    act(() => useAppStore.getState().setProfile('u1', { avatarPath: null, identity: NO_IDENTITY, preferences: {} }));
    const { result } = renderHook(() => useAccountData(failing, ACCOUNT));
    await act(() => result.current.toggleLeaderboards());
    expect(result.current.notice).toBe('saveFailed');
    expect(result.current.showOnLeaderboards).toBe(true);
    await act(() => result.current.togglePublicFirstName());
    expect(result.current.publicFirstName).toBe(false);
    await act(() => result.current.download());
    expect(result.current.notice).toBe('exportFailed');
    await act(() => result.current.downloadReport());
    expect(result.current.notice).toBe('exportFailed');
    expect(makeReportPdf).not.toHaveBeenCalled();
    expect(result.current.busy).toBe(false);
  });

  it('has no first-name switch before the preferences are loaded, and a confirm with nothing asked does nothing', async () => {
    const { result } = renderHook(() => useAccountData(failing, ACCOUNT));
    expect(result.current.publicFirstName).toBeNull();
    await act(() => result.current.togglePublicFirstName());
    await act(() => result.current.confirmDelete());
    expect(result.current.notice).toBeNull();
  });

  it('says when the PDF can’t be made, for example from an outdated tab', async () => {
    (makeReportPdf as jest.Mock).mockRejectedValueOnce(new Error('chunk 404'));
    const { result } = renderHook(() => useAccountData(empty, ACCOUNT));
    await act(() => result.current.downloadReport());
    expect(result.current.notice).toBe('reportFailed');
    expect(result.current.busy).toBe(false);
  });
});
