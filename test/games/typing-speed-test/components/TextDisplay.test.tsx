import { render } from '@testing-library/react';
import { TextDisplay } from '../../../../src/games/typing-speed-test/components/TextDisplay';
import { textSizeStyle } from '../../../../src/games/typing-speed-test/utils/appearance';
import { getCharState } from '../../../../src/games/typing-speed-test/utils/typing';

jest.mock('../../../../src/games/typing-speed-test/utils/typing', () => {
  const actual = jest.requireActual('../../../../src/games/typing-speed-test/utils/typing');
  return { ...actual, getCharState: jest.fn(actual.getCharState) };
});

const props = {
  text: 'hello world',
  paragraphStarts: [] as number[],
  typed: 'he',
  hasError: false,
  errorIndexes: [] as number[],
  mistakes: 0,
  shakeOnMistake: false,
  textStyle: textSizeStyle('medium'),
};

describe('TextDisplay', () => {
  beforeEach(() => jest.mocked(getCharState).mockClear());

  it('skips rendering when the parent re-renders with the same props', () => {
    const { rerender } = render(<TextDisplay {...props} />);
    jest.mocked(getCharState).mockClear();

    rerender(<TextDisplay {...props} />);

    expect(getCharState).not.toHaveBeenCalled();
  });

  it('renders again and moves the caret when more is typed', () => {
    const { container, rerender } = render(<TextDisplay {...props} />);

    rerender(<TextDisplay {...props} typed="hel" />);

    expect(getCharState).toHaveBeenCalled();
    expect(container.querySelectorAll('[data-state="correct"]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-testid="caret"]')).toHaveLength(1);
  });
});
