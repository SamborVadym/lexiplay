import type { MessageKey, Translate } from '../types/i18n';
import { defaultTranslate } from './i18n';

const TIERS: readonly { from: number; key: MessageKey }[] = [
  { from: 0.9, key: 'encourage.t90' },
  { from: 0.6, key: 'encourage.t60' },
  { from: 0.35, key: 'encourage.t35' },
  { from: 0.15, key: 'encourage.t15' },
  { from: 0, key: 'encourage.t0' },
];

/** A short message for the results screen, based on the share of possible words found. */
export const encouragement = (found: number, total: number, isNewBest = false, t: Translate = defaultTranslate): string => {
  const share = total > 0 ? found / total : 0;
  const key = TIERS.find(({ from }) => share >= from)?.key;
  const tier = key === undefined ? '' : t(key);
  return isNewBest && found > 0 ? t('encourage.newBest', { message: tier }) : tier;
};
