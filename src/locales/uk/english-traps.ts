import type { Message, MessageKey } from '../../games/english-traps/types/i18n';

export const englishTraps = {
  'intro.text': '{count} коротких запитань про пастки англійської: хибні друзі перекладача, дослівний переклад, прийменники та слова, які легко сплутати. Після кожної відповіді побачиш пояснення.',
  'intro.start': 'Почати',
  'intro.loading': 'Завантажуємо пастки…',

  'trap.progress': 'Пастка {current} з {total}',
  'trap.options': 'Варіанти відповіді',
  'trap.correct': 'Правильно!',
  'trap.wrong': 'Попався! Правильна відповідь: {answer}',
  'trap.example': 'Приклад',
  'trap.next': 'Наступна пастка',
  'trap.finish': 'Подивитися результати',

  'topic.false-friend': 'Хибні друзі',
  'topic.calque': 'Дослівний переклад',
  'topic.preposition': 'Прийменники',
  'topic.confused-pair': 'Слова, які плутають',
  'topic.grammar': 'Граматичні помилки',

  'results.title': 'Результати',
  'results.score': '{score} з {total} правильно',
  'results.perfect': 'Жодна пастка тебе не впіймала. Чудово!',
  'results.topics': 'За видами пасток',
  'results.missed': 'Варто повторити',
  'results.yourAnswer': 'Твоя відповідь: {answer}',
  'results.rightAnswer': 'Правильна відповідь: {answer}',
  'results.again': 'Грати ще',
} as const satisfies Record<MessageKey, Message>;
