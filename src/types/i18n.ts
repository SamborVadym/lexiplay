import type { en } from '../locales/en/app';

export type Language = 'uk' | 'en';

/** A message: plain text, or a plural message with a form per `Intl.PluralRules` category (taken from `count`). */
export type Message = string | ({ other: string } & Partial<Record<Intl.LDMLPluralRule, string>>);

export type MessageParams = Readonly<Record<string, string | number>>;

export type Translate = (key: MessageKey, params?: MessageParams) => string;

/** Every key is defined in `src/locales/en/app.ts`; the other languages must have exactly the same keys. */
export type MessageKey = keyof typeof en;
