import { Fragment, memo, useMemo } from 'react';
import { useCaretScroll } from '../hooks/useCaretScroll';
import { useShake } from '../hooks/useShake';
import { charClassName } from '../utils/styles';
import { splitIntoWords } from '../utils/text';
import { getCharState } from '../utils/typing';
import type { TextSizeStyle } from '../types/appearance';

interface TextDisplayProps {
  text: string;
  paragraphStarts: readonly number[];
  typed: string;
  hasError: boolean;
  errorIndexes: readonly number[];
  /** Mistakes so far: the box shakes when it goes up. */
  mistakes: number;
  /** Off on touch screens, where a shaking text box is unpleasant. */
  shakeOnMistake: boolean;
  textStyle: TextSizeStyle;
}

const TextDisplayView = ({
  text,
  paragraphStarts,
  typed,
  hasError,
  errorIndexes,
  mistakes,
  shakeOnMistake,
  textStyle,
}: TextDisplayProps) => {
  const words = useMemo(() => splitIntoWords(text), [text]);
  const breaks = useMemo(() => new Set(paragraphStarts), [paragraphStarts]);
  const errors = useMemo(() => new Set(errorIndexes), [errorIndexes]);
  const { containerRef, caretRef } = useCaretScroll(textStyle.lineHeightPx);
  const shakeRef = useShake(mistakes, shakeOnMistake);

  return (
    <div ref={shakeRef}>
      <div
        ref={containerRef}
        data-testid="text-display"
        className={`relative overflow-hidden font-mono select-none ${textStyle.box}`}
      >
        {words.map((word) => (
          <Fragment key={word.start}>
            {breaks.has(word.start) && (
              <span data-testid="paragraph-break" className={`block ${textStyle.paragraphBreak}`} aria-hidden="true" />
            )}
            <span className="inline-block whitespace-pre">
              {[...word.text].map((char, offset) => {
                const index = word.start + offset;
                const isCaret = index === typed.length;
                const state = getCharState(text, typed, index, hasError, errors);

                return (
                  <span
                    key={index}
                    ref={isCaret ? caretRef : undefined}
                    data-state={state}
                    className={`relative ${charClassName(state)}`}
                  >
                    {isCaret && (
                      <span
                        data-testid="caret"
                        className={`absolute -left-px w-0.5 animate-pulse bg-amber-400 ${textStyle.caret}`}
                      />
                    )}
                    {char}
                  </span>
                );
              })}
            </span>
          </Fragment>
        ))}
      </div>
    </div>
  );
};

/**
 * The 100 ms timer re-renders the parent on every tick, but the text box only changes when
 * the typed text or the settings do. Memoising it skips ~500 spans and a caret layout read per tick.
 */
export const TextDisplay = memo(TextDisplayView);
