import type { ChangeEvent, FormEvent } from 'react';
import { act, renderHook } from '@testing-library/react';
import { NAMES_KEY, useCertificate } from '../../../../src/games/typing-speed-test/hooks/useCertificate';
import { downloadCertificatePdf, PdfLoadError as LoadError } from '../../../../src/games/typing-speed-test/utils/certificatePdf';
import { makeResult } from '../test-utils/fixtures';
import { useAppStore } from '../../../../src/store/appStore';
import type { Identity } from '../../../../src/types/profile';

const signIn = (identity: Partial<Identity>) =>
  act(() => {
    useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'olena@example.com' });
    useAppStore.getState().setProfile('u1', { avatarPath: null, identity: { firstName: null, lastName: null, nickname: null, ...identity } });
  });

jest.mock('../../../../src/games/typing-speed-test/utils/certificatePdf', () => ({
  downloadCertificatePdf: jest.fn(),
  PdfLoadError: class PdfLoadError extends Error {},
}));

const download = jest.mocked(downloadCertificatePdf);
const change = (value: string) => ({ target: { value } }) as ChangeEvent<HTMLInputElement>;
const submitEvent = () => ({ preventDefault: jest.fn() }) as unknown as FormEvent<HTMLFormElement>;

let consoleError: jest.SpyInstance;

describe('useCertificate', () => {
  beforeEach(() => {
    download.mockReset();
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('opens, fills and remembers names', () => {
    const { result } = renderHook(() => useCertificate(makeResult()));
    expect(result.current.isOpen).toBe(false);

    act(() => result.current.open());
    act(() => result.current.onFirstNameChange(change('Vadym')));
    expect(result.current.canSubmit).toBe(false);
    act(() => result.current.onLastNameChange(change('Sambor')));

    expect(result.current.isOpen).toBe(true);
    expect(result.current.canSubmit).toBe(true);
    expect(result.current.showNameHint).toBe(false);

    act(() => result.current.onLastNameChange(change('Самбор')));
    expect(result.current.showNameHint).toBe(true);
    expect(result.current.canSubmit).toBe(false);
    act(() => result.current.onLastNameChange(change('Sambor')));
    expect(JSON.parse(sessionStorage.getItem(NAMES_KEY) ?? '{}')).toEqual({
      firstName: 'Vadym',
      lastName: 'Sambor',
    });

    act(() => result.current.close());
    expect(result.current.isOpen).toBe(false);
  });

  it('downloads the PDF for the result', async () => {
    sessionStorage.setItem(NAMES_KEY, JSON.stringify({ firstName: 'Vadym', lastName: 'Sambor' }));
    download.mockResolvedValue();
    const { result } = renderHook(() => useCertificate(makeResult({ wpm: 70 })));
    const event = submitEvent();
    act(() => result.current.open());

    await act(() => result.current.onSubmit(event));

    expect(event.preventDefault).toHaveBeenCalled();
    expect(download).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: 'Vadym Sambor', wpm: 70 }),
    );
    expect(result.current.status).toBe('idle');
    expect(result.current.isOpen).toBe(false);
  });

  it('shows an error when the PDF fails, and clears it on close', async () => {
    sessionStorage.setItem(NAMES_KEY, JSON.stringify({ firstName: 'A', lastName: 'B' }));
    download.mockRejectedValue(new Error('no canvas'));
    const { result } = renderHook(() => useCertificate(makeResult()));
    act(() => result.current.open());

    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.status).toBe('error');
    expect(result.current.isOpen).toBe(true);

    expect(consoleError).toHaveBeenCalledWith('Certificate PDF failed:', expect.any(Error));

    act(() => result.current.close());
    expect(result.current.status).toBe('idle');
  });

  it('tells a library that cannot be loaded apart from other errors', async () => {
    sessionStorage.setItem(NAMES_KEY, JSON.stringify({ firstName: 'A', lastName: 'B' }));
    download.mockRejectedValue(new LoadError('chunk 404'));
    const { result } = renderHook(() => useCertificate(makeResult()));
    act(() => result.current.open());

    await act(() => result.current.onSubmit(submitEvent()));

    expect(result.current.status).toBe('load-error');
    expect(result.current.isOpen).toBe(true);
  });

  it('does nothing without a result or names', async () => {
    const { result } = renderHook(() => useCertificate(null));

    await act(() => result.current.onSubmit(submitEvent()));
    expect(download).not.toHaveBeenCalled();
  });

  describe('signed in', () => {
    it('makes the PDF at once from the profile name, in English letters, without the form', async () => {
      download.mockResolvedValue();
      signIn({ firstName: 'Юлія', lastName: 'Згурська' });
      const { result } = renderHook(() => useCertificate(makeResult({ wpm: 70 })));

      await act(async () => result.current.open());
      expect(result.current.isOpen).toBe(false);
      expect(download).toHaveBeenCalledWith(expect.objectContaining({ fullName: 'Yuliia Zghurska', wpm: 70 }));
      expect(result.current.status).toBe('idle');
    });

    it('uses the first name alone when the profile has no last name', async () => {
      download.mockResolvedValue();
      signIn({ firstName: 'Olena' });
      const { result } = renderHook(() => useCertificate(makeResult()));
      await act(async () => result.current.open());
      expect(download).toHaveBeenCalledWith(expect.objectContaining({ fullName: 'Olena' }));
    });

    it('reports a failure next to the button', async () => {
      download.mockRejectedValue(new LoadError('chunk 404'));
      signIn({ firstName: 'Olena' });
      const { result } = renderHook(() => useCertificate(makeResult()));
      await act(async () => result.current.open());
      expect(result.current.isOpen).toBe(false);
      expect(result.current.status).toBe('load-error');
    });

    it('opens the form, started from the profile name, when it cannot be written in English letters', () => {
      signIn({ firstName: 'Олена', lastName: 'Ёлкина' });
      const { result } = renderHook(() => useCertificate(makeResult()));
      act(() => result.current.open());
      expect(download).not.toHaveBeenCalled();
      expect(result.current.isOpen).toBe(true);
      expect(result.current.names).toEqual({ firstName: 'Olena', lastName: 'Ёlkyna' });
      expect(result.current.showNameHint).toBe(true);
    });

    it('asks for the name when the profile has none', () => {
      sessionStorage.setItem(NAMES_KEY, JSON.stringify({ firstName: 'Vadym', lastName: 'Sambor' }));
      signIn({ nickname: 'olena_k' });
      const { result } = renderHook(() => useCertificate(makeResult()));
      act(() => result.current.open());
      expect(result.current.isOpen).toBe(true);
      expect(result.current.names).toEqual({ firstName: 'Vadym', lastName: 'Sambor' });
    });
  });
});
