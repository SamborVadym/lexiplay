import { typingSpeedTest as en } from '../../../locales/en/typing-speed-test';
import { typingSpeedTest as uk } from '../../../locales/uk/typing-speed-test';
import type { Language, Message, MessageKey, MessageParams, Translate } from '../types/i18n';

const CATALOGS: Readonly<Record<Language, Readonly<Record<MessageKey, Message>>>> = { en, uk };

const fill = (text: string, params: MessageParams): string =>
  text.replace(/\{(\w+)\}/g, (placeholder, name: string) => (name in params ? String(params[name]) : placeholder));

/** The message for a key in a language; a plural message takes its form from `params.count`. */
export const translate = (language: Language, key: MessageKey, params: MessageParams = {}): string => {
  const message = CATALOGS[language][key];
  if (typeof message === 'string') return fill(message, params);
  const count = Number(params['count'] ?? 0);
  const form = new Intl.PluralRules(language).select(count);
  return fill(message[form] ?? message.other, params);
};

export const translator = (language: Language): Translate => (key, params) => translate(language, key, params);

/** English: what the components and helpers use when nobody gives them a translator. */
export const defaultTranslate: Translate = translator('en');
