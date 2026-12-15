import { renderHook, waitFor } from '@testing-library/react';
import { useMissedDefinitions } from '../../../../src/games/word-builder/hooks/useMissedDefinitions';
import type { DefinitionResult } from '../../../../src/games/word-builder/types/definitions';

describe('useMissedDefinitions', () => {
  it('loads the definitions one word at a time', async () => {
    const order: string[] = [];
    const fetcher = jest.fn(async (word: string): Promise<DefinitionResult> => {
      order.push(word);
      return word === 'tea' ? { status: 'found', entries: [{ partOfSpeech: 'noun', text: 'A drink' }] } : { status: 'missing' };
    });
    const { result } = renderHook(() => useMissedDefinitions(['tea', 'ear'], fetcher));
    await waitFor(() => expect(Object.keys(result.current)).toHaveLength(2));
    expect(order).toEqual(['tea', 'ear']);
    expect(result.current['ear']).toEqual({ status: 'missing' });
  });

  it('stops loading after unmount', async () => {
    let resolve: (value: DefinitionResult) => void = () => {};
    const fetcher = jest.fn(() => new Promise<DefinitionResult>((r) => (resolve = r)));
    const { result, unmount } = renderHook(() => useMissedDefinitions(['tea', 'ear'], fetcher));
    unmount();
    resolve({ status: 'missing' });
    await Promise.resolve();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.current).toEqual({});
  });

  it('does nothing for an empty list, using the real fetcher by default', () => {
    const { result } = renderHook(() => useMissedDefinitions([]));
    expect(result.current).toEqual({});
  });
});
