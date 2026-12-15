import type { Message, MessageKey } from '../types/i18n';

/** Ukrainian interface text. It must have exactly the keys of `en.ts` (a test checks it). */
export const uk = {
  'header.home': 'Lexiplay, головна',
  'header.themeToLight': 'Увімкнути світлу тему',
  'header.themeToDark': 'Увімкнути темну тему',
  'header.language': 'Мова',

  'hero.badge': 'Ігри та інструменти для вивчення англійської',
  'hero.title': 'Вчи англійську, граючи',
  'hero.text':
    'Lexiplay — це платформа, що розвивається, для тих, хто хоче вивчати слова й англійську в ігровому режимі. Обирай гру, грай по кілька хвилин на день і дивись, як росте твій словниковий запас.',
  'hero.point1': 'Короткі раунди по кілька хвилин',
  'hero.point2': 'Нові ігри додаємо регулярно',
  'hero.point3': 'Працює на телефоні та комп’ютері',
  'hero.cta': 'Обрати гру',

  'games.title': 'Ігри',
  'games.more': 'Незабаром з’являться нові ігри та інструменти.',
  'game.loading': 'Завантажуємо гру…',
  'game.back': '← Усі ігри',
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

  'dialog.close': 'Закрити',

  'account.signIn': 'Увійти',
  'account.open': 'Твій акаунт ({email})',
  'account.title': 'Твій акаунт',
  'account.signedInAs': 'Ти увійшов як {email}',
  'account.level': 'Твій рівень англійської',
  'account.synced': 'Рівень і мова інтерфейсу зберігаються в акаунті.',
  'account.signOut': 'Вийти',

  'auth.title.signIn': 'Вхід у Lexiplay',
  'auth.title.signUp': 'Створення акаунта',
  'auth.intro': 'Твій рівень, налаштування й прогрес зберігаються в акаунті та доступні на будь-якому пристрої.',
  'auth.google': 'Продовжити з Google',
  'auth.or': 'або через email',
  'auth.email': 'Email',
  'auth.password': 'Пароль',
  'auth.submit.signIn': 'Увійти',
  'auth.submit.signUp': 'Створити акаунт',
  'auth.switch.toSignUp': 'Ще немає акаунта? Створи його',
  'auth.switch.toSignIn': 'Вже маєш акаунт? Увійди',
  'auth.sent.title': 'Перевір пошту',
  'auth.sent.text': 'Ми надіслали посилання для підтвердження на',
  'auth.sent.step1': 'Відкрий лист від Supabase Auth.',
  'auth.sent.step2': 'Натисни в ньому посилання для підтвердження.',
  'auth.sent.step3': 'Lexiplay відкриється знову, і ти вже будеш у своєму акаунті.',
  'auth.sent.spam': 'Листа немає кілька хвилин? Перевір папку «Спам» або надішли ще раз.',
  'auth.sent.resend': 'Надіслати лист ще раз',
  'auth.sent.resent': 'Надіслали ще раз. Перевір пошту.',
  'auth.sent.back': 'Назад до входу',
  'auth.landing.confirmed.title': 'Email підтверджено',
  'auth.landing.confirmed.text': 'Вітаємо в Lexiplay! Ти увійшов, і твій рівень та налаштування зберігаються в акаунті.',
  'auth.landing.expired.title': 'Термін дії посилання минув',
  'auth.landing.expired.text':
    'Посилання для підтвердження працює лише один раз і недовго. Увійди з email і паролем: якщо пошту ще треба підтвердити, там можна отримати нове посилання.',
  'auth.landing.failed.title': 'Посилання не спрацювало',
  'auth.landing.failed.text':
    'З посиланням для підтвердження щось пішло не так. Увійди з email і паролем: якщо пошту ще треба підтвердити, там можна отримати нове посилання.',
  'auth.landing.ok': 'Грати',
  'auth.landing.signIn': 'Увійти',
  'auth.error.invalidCredentials': 'Неправильний email або пароль.',
  'auth.error.emailNotConfirmed': 'Спершу підтвердь email: відкрий посилання з листа.',
  'auth.error.userExists': 'Акаунт із цим email уже існує. Увійди в нього.',
  'auth.error.weakPassword': 'Пароль надто слабкий. Обери довший.',
  'auth.error.rateLimit': 'Забагато спроб. Зачекай кілька хвилин і спробуй ще раз.',
  'auth.error.generic': 'Щось пішло не так. Перевір з’єднання і спробуй ще раз.',

  'level.beginner': 'Початковий (A1)',
  'level.elementary': 'Елементарний (A2)',
  'level.pre-intermediate': 'Нижче середнього (A2–B1)',
  'level.intermediate': 'Середній (B1)',
  'level.upper-intermediate': 'Вище середнього (B2)',
  'level.advanced': 'Просунутий (C1–C2)',

  'footer.text': 'Lexiplay: практикуй англійську із задоволенням.',
} as const satisfies Record<MessageKey, Message>;
