import type { grammarQuiz as en } from '../../../locales/en/grammar-quiz';

import type { Language, MessageParams } from '../../../types/i18n';

/** The interface language is Sokeeable's. */
export type { Language };

export type Translate = (key: MessageKey, params?: MessageParams) => string;

/** Every key is defined in `src/locales/en/grammar-quiz.ts`; the other languages must have exactly the same keys. */
export type MessageKey = keyof typeof en;
