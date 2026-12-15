import { renderHook, waitFor } from '@testing-library/react';
import { useDictionary } from '../../../../src/games/word-builder/hooks/useDictionary';

describe('useDictionary', () => {
  it('loads the bundled dictionary by default', async () => {
    const { result } = renderHook(() => useDictionary());
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('reports ready with the words', async () => {
    const load = () => Promise.resolve(new Set(['cat']));
    const { result } = renderHook(() => useDictionary(load));
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', words: new Set(['cat']) }));
  });

  it('reports an error when loading fails', async () => {
    const load = () => Promise.reject(new Error('nope'));
    const { result } = renderHook(() => useDictionary(load));
    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('ignores a result that arrives after unmount', async () => {
    let resolve: (words: ReadonlySet<string>) => void = () => {};
    const load = () => new Promise<ReadonlySet<string>>((r) => (resolve = r));
    const { result, unmount } = renderHook(() => useDictionary(load));
    unmount();
    resolve(new Set());
    await Promise.resolve();
    expect(result.current.status).toBe('loading');
  });

  it('ignores a failure that arrives after unmount', async () => {
    let reject: () => void = () => {};
    const load = () => new Promise<ReadonlySet<string>>((_, r) => (reject = r));
    const { result, unmount } = renderHook(() => useDictionary(load));
    unmount();
    reject();
    await Promise.resolve();
    expect(result.current.status).toBe('loading');
  });
});
