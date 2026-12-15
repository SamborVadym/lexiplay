import { useEffect, useRef } from 'react';

/**
 * Scrolls the text box so the caret's line is the second visible line,
 * which keeps the line you just typed and the lines ahead in view.
 */
export const useCaretScroll = (lineHeightPx: number) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);

  // Runs after every render: the caret moves on each typed character.
  useEffect(() => {
    const container = containerRef.current;
    const caret = caretRef.current;

    if (container && caret) {
      container.scrollTop = Math.max(0, caret.offsetTop - lineHeightPx);
    }
  });

  return { containerRef, caretRef };
};
