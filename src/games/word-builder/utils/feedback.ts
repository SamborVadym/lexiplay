import type { FeedbackKind, Tone } from '../types/feedback';
import type { GameState } from '../types/game';

/**
 * What changed between two game states: a word was accepted, a word was rejected, or time ran out. Typing a non-English
 * letter is not a rejected word (it already shows a message on every key press), so it gets nothing.
 */
export const feedbackFor = (previous: GameState, next: GameState): FeedbackKind | null => {
  if (previous === next) return null;
  if (previous.phase === 'playing' && next.phase === 'finished') return 'finish';
  if (next.phase !== 'playing') return null;
  if (next.words.length > previous.words.length) return 'accept';
  if (next.error !== null && next.error !== 'non-english') return 'reject';
  return null;
};

/** Short, quiet sounds made in the browser (no audio files). */
export const TONES: Readonly<Record<FeedbackKind, readonly Tone[]>> = {
  accept: [
    { frequency: 660, start: 0, duration: 0.08, type: 'sine' },
    { frequency: 880, start: 0.07, duration: 0.1, type: 'sine' },
  ],
  reject: [{ frequency: 180, start: 0, duration: 0.16, type: 'triangle' }],
  finish: [
    { frequency: 523, start: 0, duration: 0.14, type: 'sine' },
    { frequency: 659, start: 0.13, duration: 0.14, type: 'sine' },
    { frequency: 784, start: 0.26, duration: 0.24, type: 'sine' },
  ],
};

const VOLUME = 0.08;

/** Plays the tones of `kind` on an audio context. */
export const playTones = (context: AudioContext, kind: FeedbackKind): void => {
  const now = context.currentTime;
  for (const { frequency, start, duration, type } of TONES[kind]) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    // Fade in and out quickly so the beeps don't click.
    gain.gain.setValueAtTime(0, now + start);
    gain.gain.linearRampToValueAtTime(VOLUME, now + start + 0.01);
    gain.gain.linearRampToValueAtTime(0, now + start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now + start);
    oscillator.stop(now + start + duration);
  }
};

/** A small side-to-side shake for the Web Animations API. */
export const SHAKE_KEYFRAMES: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-8px)' },
  { transform: 'translateX(8px)' },
  { transform: 'translateX(-5px)' },
  { transform: 'translateX(5px)' },
  { transform: 'translateX(0)' },
];
export const SHAKE_MS = 320;
