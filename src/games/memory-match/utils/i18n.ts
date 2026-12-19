import { memoryMatch as en } from '../../../locales/en/memory-match';
import { memoryMatch as uk } from '../../../locales/uk/memory-match';
import { createCatalog } from '../../../utils/catalog';
import type { MessageKey } from '../types/i18n';

export const { translate, translator } = createCatalog<MessageKey>({ en, uk });
