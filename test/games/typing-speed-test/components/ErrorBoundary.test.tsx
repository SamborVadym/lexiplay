import { defaultTranslate } from '../../../../src/games/typing-speed-test/utils/i18n';
import { fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from '../../../../src/games/typing-speed-test/components/ErrorBoundary';

let shouldCrash = true;

const Crashy = () => {
  if (shouldCrash) {
    throw new Error('boom');
  }

  return <p>All fine</p>;
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    shouldCrash = true;
    // React logs the caught error; keep the test output clean.
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows its children when nothing fails', () => {
    shouldCrash = false;
    render(
      <ErrorBoundary t={defaultTranslate}>
        <Crashy />
      </ErrorBoundary>,
    );

    expect(screen.getByText('All fine')).toBeInTheDocument();
  });

  it('shows a message when a child crashes, and can try again', () => {
    render(
      <ErrorBoundary t={defaultTranslate}>
        <Crashy />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();

    shouldCrash = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('All fine')).toBeInTheDocument();
  });
});
