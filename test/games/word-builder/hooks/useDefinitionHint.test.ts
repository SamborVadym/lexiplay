import { act, renderHook } from '@testing-library/react';
import { useDefinitionHint } from '../../../../src/games/word-builder/hooks/useDefinitionHint';
import type { DefinitionResult } from '../../../../src/games/word-builder/types/definitions';

const found: DefinitionResult = { status: 'found', entries: [{ partOfSpeech: 'noun', text: 'A thing.' }] };

describe('useDefinitionHint', () => {
  it('opens, loads the definition once and closes', async () => {
    const fetcher = jest.fn(() => Promise.resolve(found));
    const { result } = renderHook(() => useDefinitionHint('thing', fetcher));
    expect(result.current.open).toBe(false);
    expect(result.current.state).toEqual({ status: 'idle' });

    await act(async () => result.current.show());
    expect(result.current.open).toBe(true);
    expect(result.current.state).toEqual(found);

    act(() => result.current.hide());
    expect(result.current.open).toBe(false);
    await act(async () => result.current.show());
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('shows loading while the fetch is pending', async () => {
    let resolve: (value: DefinitionResult) => void = () => {};
    const fetcher = jest.fn(() => new Promise<DefinitionResult>((r) => (resolve = r)));
    const { result } = renderHook(() => useDefinitionHint('thing', fetcher));
    act(() => result.current.show());
    expect(result.current.state).toEqual({ status: 'loading' });
    act(() => result.current.show()); // a second hover while loading does not fetch again
    expect(fetcher).toHaveBeenCalledTimes(1);
    await act(async () => resolve(found));
    expect(result.current.state).toEqual(found);
  });

  it('retries after a failure, but not after "no definition"', async () => {
    const fetcher = jest
      .fn<Promise<DefinitionResult>, []>()
      .mockResolvedValueOnce({ status: 'unavailable' })
      .mockResolvedValueOnce({ status: 'missing' });
    const { result } = renderHook(() => useDefinitionHint('thing', fetcher));
    await act(async () => result.current.show());
    expect(result.current.state).toEqual({ status: 'unavailable' });
    await act(async () => result.current.show());
    expect(result.current.state).toEqual({ status: 'missing' });
    await act(async () => result.current.show());
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('closes on Escape and on scroll, but ignores other keys', async () => {
    const fetcher = jest.fn(() => Promise.resolve(found));
    const { result } = renderHook(() => useDefinitionHint('thing', fetcher));
    await act(async () => result.current.show());
    act(() => result.current.handleKeyDown({ key: 'a' }));
    expect(result.current.open).toBe(true);
    act(() => result.current.handleKeyDown({ key: 'Escape' }));
    expect(result.current.open).toBe(false);

    await act(async () => result.current.show());
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(result.current.open).toBe(false);
  });

  it('positions the tooltip under the button, kept inside the window', async () => {
    const fetcher = jest.fn(() => Promise.resolve(found));
    const { result } = renderHook(() => useDefinitionHint('thing', fetcher));
    const button = document.createElement('button');
    button.getBoundingClientRect = () => ({ left: 0, width: 20, bottom: 100, top: 80, right: 20, height: 20, x: 0, y: 80, toJSON: () => ({}) });
    (result.current.buttonRef as { current: HTMLButtonElement | null }).current = button;
    await act(async () => result.current.show());
    expect(result.current.position.top).toBe(108);
    expect(result.current.position.left).toBe(136); // 128 (half the tooltip) + 8 (margin): not off the left edge
  });
});
