import { pictureMatch as en } from '../../../locales/en/picture-match';
import { pictureMatch as uk } from '../../../locales/uk/picture-match';
import { createCatalog } from '../../../utils/catalog';
import type { MessageKey } from '../types/i18n';

export const { translate, translator } = createCatalog<MessageKey>({ en, uk });
