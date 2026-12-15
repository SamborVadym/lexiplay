import type { Appearance, TextSize, TextSizeStyle } from '../types/appearance';
import type { ChoiceOption } from '../types/common';
import type { MessageKey, Translate } from '../types/i18n';

export const APPEARANCE_KEY = 'typing-speed-test:appearance';

export const defaultAppearance: Appearance = { textSize: 'medium' };

export const TEXT_SIZES: readonly { id: TextSize; labelKey: MessageKey }[] = [
  { id: 'small', labelKey: 'size.small' },
  { id: 'medium', labelKey: 'size.medium' },
  { id: 'large', labelKey: 'size.large' },
];

/** The text size choices with their labels in the interface language. */
export const textSizeOptions = (t: Translate): readonly ChoiceOption<TextSize>[] =>
  TEXT_SIZES.map(({ id, labelKey }) => ({ id, label: t(labelKey) }));

/** On a narrow screen the box shows 4 shorter lines, so it fits above the on-screen keyboard. */
const COMPACT_TEXT_SIZE_STYLES: Record<TextSize, TextSizeStyle> = {
  small: { box: 'h-32 text-base leading-8', paragraphBreak: 'h-8', caret: 'top-1 h-6', lineHeightPx: 32 },
  medium: { box: 'h-40 text-lg leading-10', paragraphBreak: 'h-10', caret: 'top-1.5 h-7', lineHeightPx: 40 },
  large: { box: 'h-48 text-xl leading-12', paragraphBreak: 'h-12', caret: 'top-2 h-8', lineHeightPx: 48 },
};

const TEXT_SIZE_STYLES: Record<TextSize, TextSizeStyle> = {
  small: { box: 'h-60 text-xl leading-10', paragraphBreak: 'h-10', caret: 'top-1 h-7', lineHeightPx: 40 },
  medium: { box: 'h-72 text-2xl leading-12', paragraphBreak: 'h-12', caret: 'top-1 h-9', lineHeightPx: 48 },
  large: { box: 'h-84 text-3xl leading-14', paragraphBreak: 'h-14', caret: 'top-1 h-11', lineHeightPx: 56 },
};

export const textSizeStyle = (size: TextSize, compact = false): TextSizeStyle =>
  (compact ? COMPACT_TEXT_SIZE_STYLES : TEXT_SIZE_STYLES)[size];

const isTextSize = (value: unknown): value is TextSize =>
  TEXT_SIZES.some(({ id }) => id === value);

export const isAppearance = (value: unknown): value is Appearance => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return isTextSize((value as Record<string, unknown>)['textSize']);
};
