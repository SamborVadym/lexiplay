import { renderHook } from '@testing-library/react';
import { useFeedback } from '../../../../src/games/word-builder/hooks/useFeedback';

const fakeAudio = () => {
  const node = { connect: jest.fn((next: unknown) => next), start: jest.fn(), stop: jest.fn() };
  const param = { setValueAtTime: jest.fn(), linearRampToValueAtTime: jest.fn() };
  return {
    currentTime: 0,
    destination: {},
    createOscillator: jest.fn(() => ({ ...node, frequency: { value: 0 } })),
    createGain: jest.fn(() => ({ ...node, gain: param })),
    close: jest.fn(() => Promise.resolve()),
  } as unknown as AudioContext;
};

const withShakeTarget = (shakeRef: { current: HTMLDivElement | null }) => {
  const animate = jest.fn();
  shakeRef.current = { animate } as unknown as HTMLDivElement;
  return animate;
};

describe('useFeedback', () => {
  afterEach(() => {
    // @ts-expect-error -- jsdom has no matchMedia; put it back the way it was
    delete window.matchMedia;
  });

  it('plays sounds with one audio context, and closes it at the end', () => {
    const audio = fakeAudio();
    const createAudio = jest.fn(() => audio);
    const { result, unmount } = renderHook(() => useFeedback({ sound: true, animations: false, createAudio }));
    result.current.play('accept');
    result.current.play('finish');
    expect(createAudio).toHaveBeenCalledTimes(1);
    expect(audio.createOscillator).toHaveBeenCalledTimes(5);
    unmount();
    expect(audio.close).toHaveBeenCalled();
  });

  it('stays quiet when sound is off or the browser has no audio', () => {
    const createAudio = jest.fn(() => null);
    const { result, rerender } = renderHook((sound: boolean) => useFeedback({ sound, animations: false, createAudio }), {
      initialProps: false,
    });
    result.current.play('accept');
    expect(createAudio).not.toHaveBeenCalled();
    rerender(true);
    result.current.play('accept');
    expect(createAudio).toHaveBeenCalled();
  });

  it('uses the browser audio by default, if there is one', () => {
    const { result, unmount } = renderHook(() => useFeedback({ sound: true, animations: false }));
    expect(() => result.current.play('reject')).not.toThrow();
    globalThis.AudioContext = jest.fn(fakeAudio) as unknown as typeof AudioContext;
    const second = renderHook(() => useFeedback({ sound: true, animations: false }));
    second.result.current.play('reject');
    expect(globalThis.AudioContext).toHaveBeenCalled();
    second.unmount();
    unmount();
    // @ts-expect-error -- jsdom has no AudioContext; put it back the way it was
    delete globalThis.AudioContext;
  });

  it('shakes on a rejected word only, when animations are on', () => {
    const { result, rerender } = renderHook((animations: boolean) => useFeedback({ sound: false, animations }), {
      initialProps: true,
    });
    const animate = withShakeTarget(result.current.shakeRef);
    result.current.play('accept');
    expect(animate).not.toHaveBeenCalled();
    result.current.play('reject');
    expect(animate).toHaveBeenCalledTimes(1);
    rerender(false);
    result.current.play('reject');
    expect(animate).toHaveBeenCalledTimes(1);
  });

  it('does not shake when the system asks for reduced motion', () => {
    window.matchMedia = jest.fn(() => ({ matches: true }) as MediaQueryList);
    const { result } = renderHook(() => useFeedback({ sound: false, animations: true }));
    const animate = withShakeTarget(result.current.shakeRef);
    result.current.play('reject');
    expect(animate).not.toHaveBeenCalled();
  });

  it('is fine without an element to shake', () => {
    const { result } = renderHook(() => useFeedback({ sound: false, animations: true }));
    expect(() => result.current.play('reject')).not.toThrow();
  });
});
