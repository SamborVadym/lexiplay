import { grammarQuiz as en } from '../../../locales/en/grammar-quiz';
import { grammarQuiz as uk } from '../../../locales/uk/grammar-quiz';
import { createCatalog } from '../../../utils/catalog';
import type { MessageKey } from '../types/i18n';

export const { translate, translator, defaultTranslate } = createCatalog<MessageKey>({ en, uk });
