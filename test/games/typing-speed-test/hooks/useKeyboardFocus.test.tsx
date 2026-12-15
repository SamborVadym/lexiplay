import { act, fireEvent, render } from '@testing-library/react';
import { useKeyboardFocus } from '../../../../src/games/typing-speed-test/hooks/useKeyboardFocus';

const Area = ({ isTouch }: { isTouch: boolean }) => {
  const { areaRef, onFocus } = useKeyboardFocus(isTouch);
  return (
    <section ref={areaRef} data-testid="area">
      <input aria-label="field" onFocus={onFocus} />
    </section>
  );
};

describe('useKeyboardFocus', () => {
  const scrollIntoView = jest.fn();
  const visualViewport = new EventTarget();

  beforeEach(() => {
    scrollIntoView.mockClear();
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    Object.defineProperty(window, 'visualViewport', { value: visualViewport, configurable: true });
  });

  afterEach(() => {
    Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
  });

  it('scrolls the typing area into view on focus and when the keyboard opens, on touch screens', () => {
    const { getByLabelText, unmount } = render(<Area isTouch />);

    fireEvent.focus(getByLabelText('field'));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' });

    act(() => {
      visualViewport.dispatchEvent(new Event('resize'));
    });
    expect(scrollIntoView).toHaveBeenCalledTimes(2);

    unmount();
    visualViewport.dispatchEvent(new Event('resize'));
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it('does nothing without a touch screen', () => {
    const { getByLabelText } = render(<Area isTouch={false} />);

    fireEvent.focus(getByLabelText('field'));
    act(() => {
      visualViewport.dispatchEvent(new Event('resize'));
    });

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('does not fail where there is no visualViewport or scrollIntoView', () => {
    Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
    // @ts-expect-error jsdom has no scrollIntoView; that is the case under test
    delete HTMLElement.prototype.scrollIntoView;
    const { getByLabelText } = render(<Area isTouch />);

    expect(() => fireEvent.focus(getByLabelText('field'))).not.toThrow();
  });
});
