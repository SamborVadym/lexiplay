import { typingSpeedTest as en } from '../../../locales/en/typing-speed-test';
import { typingSpeedTest as uk } from '../../../locales/uk/typing-speed-test';
import { createCatalog } from '../../../utils/catalog';
import type { MessageKey } from '../types/i18n';

export const { translator, defaultTranslate } = createCatalog<MessageKey>({ en, uk });
