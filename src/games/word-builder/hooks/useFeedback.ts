import { useCallback, useEffect, useRef } from 'react';
import type { FeedbackKind } from '../types/feedback';
import { playTones, SHAKE_KEYFRAMES, SHAKE_MS } from '../utils/feedback';

type Options = {
  sound: boolean;
  animations: boolean;
  /** Creates the audio context (for tests); by default the browser's, if it has one. */
  createAudio?: () => AudioContext | null;
};

const browserAudio = (): AudioContext | null => (typeof AudioContext === 'undefined' ? null : new AudioContext());

const prefersReducedMotion = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Sounds and the shake animation, each switched by a setting. `shakeRef` goes on the element that shakes. */
export const useFeedback = ({ sound, animations, createAudio = browserAudio }: Options) => {
  const shakeRef = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const settings = useRef({ sound, animations, createAudio });

  useEffect(() => {
    settings.current = { sound, animations, createAudio };
  });

  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );

  const play = useCallback((kind: FeedbackKind) => {
    const current = settings.current;
    if (current.sound) {
      // Created on first use: browsers only allow sound after the player has pressed something, which they have by now.
      audio.current ??= current.createAudio();
      if (audio.current !== null) playTones(audio.current, kind);
    }
    if (kind === 'reject' && current.animations && !prefersReducedMotion()) {
      shakeRef.current?.animate?.(SHAKE_KEYFRAMES, { duration: SHAKE_MS, easing: 'ease-in-out' });
    }
  }, []);

  return { shakeRef, play };
};
