import type { en } from '../locales/en/app';

export type Language = 'uk' | 'en';

/** A message is plain text; `{name}` placeholders are replaced from the params. (Plural forms will be added when a game needs them, see Word Builder's `Message`.) */
export type Message = string;

export type MessageParams = Readonly<Record<string, string | number>>;

export type Translate = (key: MessageKey, params?: MessageParams) => string;

/** Every key is defined in `src/locales/en/app.ts`; the other languages must have exactly the same keys. */
export type MessageKey = keyof typeof en;
