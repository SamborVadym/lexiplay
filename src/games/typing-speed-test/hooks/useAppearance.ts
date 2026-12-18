import { useCallback } from 'react';
import { APPEARANCE_KEY, defaultAppearance, isAppearance, textSizeStyle } from '../utils/appearance';
import { NARROW_QUERY, useMediaQuery } from './useMediaQuery';
import { usePreference } from '../../../hooks/usePreference';
import { useSessionState } from './useSessionState';
import type { TextSize } from '../types/appearance';

/** The text size (the theme is Sokeeable's). */
export const useAppearance = () => {
  const [appearance, setAppearance] = useSessionState(
    APPEARANCE_KEY,
    isAppearance,
    defaultAppearance,
  );

  usePreference('typingAppearance', appearance, isAppearance, setAppearance);
  const isNarrow = useMediaQuery(NARROW_QUERY);

  const selectTextSize = useCallback(
    (textSize: TextSize) => setAppearance({ ...appearance, textSize }),
    [appearance, setAppearance],
  );

  return {
    appearance,
    textStyle: textSizeStyle(appearance.textSize, isNarrow),
    selectTextSize,
  };
};
