import type { DURATIONS } from '../utils/settings';
import type { TextVariant } from './text';

export type Duration = (typeof DURATIONS)[number];

export interface Settings {
  duration: Duration;
  variant: TextVariant;
  /** A wrong letter blocks the caret until the right one is typed. */
  stopOnError: boolean;
}

/** The settings a result was made with. */
export type TestMode = Pick<Settings, 'duration' | 'variant'>;
