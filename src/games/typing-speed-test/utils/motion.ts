/** A short side-to-side shake for a wrong key. */
export const SHAKE_KEYFRAMES: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-4px)' },
  { transform: 'translateX(4px)' },
  { transform: 'translateX(-2px)' },
  { transform: 'translateX(0)' },
];

export const SHAKE_DURATION_MS = 180;

/** People who ask their system for less motion get no shake. */
export const prefersReducedMotion = (win: Window): boolean =>
  typeof win.matchMedia === 'function' && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
