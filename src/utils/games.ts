import type { Accent } from '../types/game';

/** Full class names (Tailwind only sees complete strings) for the badge and the "Play" label of a card. */
export const ACCENT_CLASSES: Readonly<Record<Accent, { badge: string; label: string }>> = {
  amber: { badge: 'bg-amber-400/15 text-amber-300 ring-amber-400/30', label: 'text-amber-300' },
  emerald: { badge: 'bg-emerald-400/15 text-emerald-400 ring-emerald-400/30', label: 'text-emerald-400' },
};
