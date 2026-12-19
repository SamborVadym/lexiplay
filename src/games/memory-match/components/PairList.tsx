import { useI18n } from '../hooks/useI18n';
import type { WordPair } from '../types/memory';
import { cardClass } from '../../../utils/cardClass';

type Props = { pairs: readonly WordPair[] };

/** The board's words with their translations, to learn after the round. */
export const PairList = ({ pairs }: Props) => {
  const { t } = useI18n();
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-slate-100">{t('results.words')}</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {pairs.map((pair) => (
          <li key={pair.en} className={`${cardClass('note')} flex items-baseline justify-between gap-3`}>
            <span lang="en" className="font-semibold text-slate-100">
              {pair.en}
            </span>
            <span lang="uk" className="text-right text-amber-300">
              {pair.uk}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};
