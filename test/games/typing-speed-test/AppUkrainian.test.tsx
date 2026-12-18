import { act, fireEvent, screen, within } from '@testing-library/react';
import { render } from '../../mocks/renderInRouter';
import { TypingSpeedTest } from '../../../src/games/typing-speed-test/TypingSpeedTest';
import { typingSpeedTest as en } from '../../../src/locales/en/typing-speed-test';
import { typingSpeedTest as uk } from '../../../src/locales/uk/typing-speed-test';
import { LanguageContext } from '../../../src/hooks/useI18n';

jest.mock('../../../src/games/typing-speed-test/utils/certificatePdf', () => ({
  downloadCertificatePdf: jest.fn(),
  PdfLoadError: class PdfLoadError extends Error {},
}));

const input = () => screen.getByLabelText('Друкуй текст тут');
const fullText = () => screen.getByTestId('text-display').textContent ?? '';
const begin = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Почати друк' }));
  act(() => jest.advanceTimersByTime(3000));
};

/** English messages that Ukrainian changed: none of them may show up on a Ukrainian page. */
const leftovers = (): string[] => {
  const page = `${document.body.textContent ?? ''} ${[...document.querySelectorAll('[aria-label],[title]')]
    .map((element) => `${element.getAttribute('aria-label')} ${element.getAttribute('title')}`)
    .join(' ')}`;
  const english = Object.entries(en as Record<string, unknown>)
    .filter(([key, message]) => typeof message === 'string' && message !== (uk as Record<string, unknown>)[key])
    .map(([, message]) => message as string)
    .filter((message) => !message.includes('{') && message.length > 3);
  return english.filter((message) => page.includes(message));
};

describe('TypingSpeedTest in Ukrainian', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows no English interface text on any screen', () => {
    render(
      <LanguageContext value="uk">
        <TypingSpeedTest />
      </LanguageContext>,
    );
    expect(screen.getByRole('button', { name: 'Абзаци' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '60 с' })).toBeInTheDocument();
    expect(leftovers()).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Зупинка на помилці' }));
    begin();
    expect(screen.getByLabelText('Залишилось часу')).toBeInTheDocument();
    expect(leftovers()).toEqual([]);

    const text = fullText();
    const wrong = text[0] === 'x' ? 'y' : 'x';
    fireEvent.change(input(), { target: { value: `${wrong}${text.slice(1)}` } });
    const mistakes = screen.getByRole('region', { name: 'Твої помилки' });
    expect(within(mistakes).getByText('пробіл')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Результати' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Твої результати' })).toBeInTheDocument();
    expect(leftovers()).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Отримати сертифікат' }));
    expect(screen.getByRole('form', { name: 'Сертифікат' })).toBeInTheDocument();
    expect(leftovers()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Скасувати' }));

    fireEvent.click(within(mistakes).getByRole('button', { name: 'Потренувати ці слова' }));
    expect(screen.getByText(/Тренування: слова/)).toBeInTheDocument();
    expect(leftovers()).toEqual([]);
  });
});
