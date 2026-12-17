import type { en } from '../locales/en/app';

export type Language = 'uk' | 'en';

export type MessageParams = Readonly<Record<string, string | number>>;

export type Translate = (key: MessageKey, params?: MessageParams) => string;

/** Every key is defined in `src/locales/en/app.ts`; the other languages must have exactly the same keys. */
export type MessageKey = keyof typeof en;
