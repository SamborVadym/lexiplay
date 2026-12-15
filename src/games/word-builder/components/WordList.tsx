import { useI18n } from '../hooks/useI18n';

type Props = { words: readonly string[]; emptyText?: string };

export const WordList = ({ words, emptyText }: Props) => {
  const { t } = useI18n();
  if (words.length === 0) {
    return <p className="text-center text-slate-400">{emptyText ?? t('words.none')}</p>;
  }
  return (
    <ul aria-label={t('words.list')} className="flex flex-wrap justify-center gap-2">
      {words.map((word) => (
        <li key={word} className="rounded-full bg-emerald-400/15 px-3 py-1 text-emerald-400">
          {word}
        </li>
      ))}
    </ul>
  );
};
