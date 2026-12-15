import type { ResultWord } from '../types/game';
import { useI18n } from '../hooks/useI18n';

type Props = { words: readonly ResultWord[] };

export const AllWordsList = ({ words }: Props) => {
  const { t } = useI18n();
  return (
    <ul aria-label={t('words.all')} className="flex max-h-72 w-full flex-wrap justify-center gap-2 overflow-y-auto rounded-lg border border-slate-800 p-3">
      {words.map(({ word, found }) => (
        <li
          key={word}
          data-found={found}
          className={`rounded-full px-3 py-1 ${found ? 'bg-emerald-400/15 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}
        >
          {word}
        </li>
      ))}
    </ul>
  );
};
