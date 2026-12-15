import type { typingSpeedTest as en } from '../../../locales/en/typing-speed-test';

import type { Language } from '../../../types/i18n';

/** The interface language is Lexiplay's. */
export type { Language };

/** `{name}` placeholders are replaced from the params. A plural message has a form per `Intl.PluralRules` category and takes its form from `count`. */
export type Message = string | ({ other: string } & Partial<Record<Intl.LDMLPluralRule, string>>);

export type MessageParams = Readonly<Record<string, string | number>>;

export type Translate = (key: MessageKey, params?: MessageParams) => string;

/** Every key is defined in `src/locales/en/typing-speed-test.ts`; the other languages must have exactly the same keys. */
export type MessageKey = keyof typeof en;
