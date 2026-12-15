import type { Message, MessageKey } from '../types/i18n';

/** Ukrainian interface text. It must have exactly the keys of `en.ts` (a test checks it). */
export const uk = {
  'header.home': 'Lexiplay, головна',
  'header.themeToLight': 'Увімкнути світлу тему',
  'header.themeToDark': 'Увімкнути темну тему',
  'header.language': 'Мова',

  'hero.badge': 'Англійська для українськомовних',
  'hero.title': 'Вчи англійську, граючи',
  'hero.text':
    'Lexiplay — це платформа, що розвивається, для тих, хто хоче вивчати слова й англійську в ігровому режимі. Обирай гру, грай по кілька хвилин на день і дивись, як росте твій словниковий запас.',
  'hero.point1': 'Короткі раунди по кілька хвилин',
  'hero.point2': 'Створено з думкою про українськомовних',
  'hero.point3': 'Працює на телефоні та комп’ютері',
  'hero.cta': 'Обрати гру',

  'games.title': 'Ігри',
  'games.more': 'Незабаром з’являться нові ігри та інструменти.',
  'game.loading': 'Завантажуємо гру…',
  'game.back': '← Усі ігри',
  'game.moving': 'Ця гра переїжджає до Lexiplay. Поки що її можна пройти на окремому сайті.',
  'game.openLegacy': 'Відкрити гру',
  'notFound.title': 'Сторінку не знайдено',
  'notFound.text': 'Такої сторінки немає. Обери гру на головній.',
  'notFound.home': 'На головну',
  'game.play': 'Грати',

  'game.word-builder.title': 'Word Builder',
  'game.word-builder.description':
    'Тобі дають довге слово. Склади з його літер якомога більше коротших слів, поки не вийшов час.',
  'game.typing-speed-test.title': 'Typing Speed Test',
  'game.typing-speed-test.description':
    'Друкуй англійський текст якомога швидше й точніше та дізнайся свою швидкість у словах за хвилину.',

  'footer.text': 'Lexiplay: практикуй англійську із задоволенням.',
} as const satisfies Record<MessageKey, Message>;
