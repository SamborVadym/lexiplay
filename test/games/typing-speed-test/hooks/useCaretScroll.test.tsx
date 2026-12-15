import { render } from '@testing-library/react';
import { useCaretScroll } from '../../../../src/games/typing-speed-test/hooks/useCaretScroll';

const LINE_HEIGHT_PX = 48;

const Box = ({ show, offsetTop }: { show: boolean; offsetTop: number }) => {
  const { containerRef, caretRef } = useCaretScroll(LINE_HEIGHT_PX);

  return (
    <div ref={containerRef} data-testid="box">
      {show && (
        <span
          ref={(element) => {
            if (element) {
              Object.defineProperty(element, 'offsetTop', { value: offsetTop, configurable: true });
            }
            caretRef.current = element;
          }}
        >
          caret
        </span>
      )}
    </div>
  );
};

describe('useCaretScroll', () => {
  it('keeps the caret on the second visible line', () => {
    const { getByTestId, rerender } = render(<Box show={false} offsetTop={0} />);
    const box = getByTestId('box');
    expect(box.scrollTop).toBe(0);

    rerender(<Box show offsetTop={LINE_HEIGHT_PX * 4} />);
    expect(box.scrollTop).toBe(LINE_HEIGHT_PX * 3);

    rerender(<Box show offsetTop={0} />);
    expect(box.scrollTop).toBe(0);
  });
});
