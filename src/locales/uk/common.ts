import type { common as english } from '../en/common';

/** Header, footer, dialogs, level names and the not-found page. (Ukrainian) */
export const common = {
  'header.home': 'Lexiplay, головна',
  'header.themeToLight': 'Увімкнути світлу тему',
  'header.themeToDark': 'Увімкнути темну тему',
  'header.language': 'Мова',
  'notFound.title': 'Сторінку не знайдено',
  'notFound.text': 'Такої сторінки немає. Обери гру на головній.',
  'notFound.home': 'На головну',
  'dialog.close': 'Закрити',
  'level.beginner': 'Початковий (A1)',
  'level.elementary': 'Елементарний (A2)',
  'level.pre-intermediate': 'Нижче середнього (A2–B1)',
  'level.intermediate': 'Середній (B1)',
  'level.upper-intermediate': 'Вище середнього (B2)',
  'level.advanced': 'Просунутий (C1–C2)',
  'footer.text': 'Lexiplay: практикуй англійську із задоволенням.',
} as const satisfies Record<keyof typeof english, string>;
