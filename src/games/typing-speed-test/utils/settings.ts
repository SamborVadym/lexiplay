import { isTextVariant } from './text';
import type { Duration, Settings } from '../types/settings';

export const DURATIONS = [30, 45, 60] as const satisfies readonly Duration[];

export const SETTINGS_KEY = 'typing-speed-test:settings';

export const defaultSettings: Settings = { duration: 60, variant: 'paragraphs', stopOnError: true };

export const isDuration = (value: unknown): value is Duration =>
  DURATIONS.some((duration) => duration === value);

export const isSettings = (value: unknown): value is Settings => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const { duration, variant, stopOnError } = value as Record<string, unknown>;
  return isDuration(duration) && isTextVariant(variant) && typeof stopOnError === 'boolean';
};
