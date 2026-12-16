import { englishTraps as en } from '../../../locales/en/english-traps';
import { englishTraps as uk } from '../../../locales/uk/english-traps';
import { createCatalog } from '../../../utils/catalog';
import type { MessageKey } from '../types/i18n';

export const { translate, translator, defaultTranslate } = createCatalog<MessageKey>({ en, uk });
