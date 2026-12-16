import { wordBuilder as en } from '../../../locales/en/word-builder';
import { wordBuilder as uk } from '../../../locales/uk/word-builder';
import { createCatalog } from '../../../utils/catalog';
import type { MessageKey } from '../types/i18n';

export const { translate, translator, defaultTranslate } = createCatalog<MessageKey>({ en, uk });
