import type { Message, MessageKey } from '../../games/grammar-quiz/types/i18n';

export const grammarQuiz = {
  'intro.level': 'Твій рівень: {level}',
  'intro.text': '{count} запитань з англійської граматики, підібраних за твоїм рівнем. Обери правильну відповідь, а після кожної побачиш правило.',
  'intro.start': 'Почати тест',
  'intro.loading': 'Завантажуємо запитання…',

  'question.progress': 'Запитання {current} з {total}',
  'question.options': 'Варіанти відповіді',
  'question.correct': 'Правильно!',
  'question.wrong': 'Не зовсім. Правильна відповідь: {answer}',
  'question.rule': 'Правило',
  'question.next': 'Наступне запитання',
  'question.finish': 'Побачити результати',

  'results.title': 'Результати',
  'results.score': '{score} з {total} правильно',
  'results.time': 'Час',
  'results.perfect': 'Усі відповіді правильні. Чудова робота!',
  'results.topics': 'Теми',
  'results.missed': 'Повтори це',
  'results.yourAnswer': 'Твоя відповідь: {answer}',
  'results.rightAnswer': 'Правильна відповідь: {answer}',
  'results.retrySame': 'Спробувати ті самі запитання ще раз',
  'results.newQuestions': 'Нові запитання',
} as const satisfies Record<MessageKey, Message>;
