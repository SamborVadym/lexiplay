import { sentenceBuilder as en } from '../../../locales/en/sentence-builder';
import { sentenceBuilder as uk } from '../../../locales/uk/sentence-builder';
import { createCatalog } from '../../../utils/catalog';
import type { MessageKey } from '../types/i18n';

export const { translate, translator } = createCatalog<MessageKey>({ en, uk });
