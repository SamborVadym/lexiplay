import { useSavedWords } from '../hooks/useSavedWords';
import { useHelp } from '../hooks/useLearner';
import { useMissedDefinitions } from '../hooks/useMissedDefinitions';
import { definitionLine } from '../utils/missed';
import { useI18n } from '../hooks/useI18n';
import { Button } from '../../../components/Button';

type Props = { words: readonly string[]; more: number };

export const MissedWords = ({ words, more }: Props) => {
  const definitions = useMissedDefinitions(words, useHelp());
  const saved = useSavedWords();
  const { t } = useI18n();
  if (words.length === 0) return null;
  return (
    <section aria-labelledby="missed-heading" className="w-full max-w-md text-left">
      <h3 id="missed-heading" className="mb-2 text-center text-lg font-semibold text-slate-200">
        {t('missed.title')}
      </h3>
      <ul aria-label={t('missed.list')} className="flex flex-col gap-2">
        {words.map((word) => (
          <li key={word} className="flex items-start justify-between gap-3 rounded-lg bg-slate-800/60 px-3 py-2">
            <span>
              <strong className="text-slate-100">{word}</strong>
              <span className="text-slate-400"> · {definitionLine(definitions[word], t)}</span>
            </span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => saved.toggle(word)}
              aria-pressed={saved.isSaved(word)}
              aria-label={t(saved.isSaved(word) ? 'missed.unsaveLabel' : 'missed.saveLabel', { word })}
              className={`shrink-0 ${saved.isSaved(word) ? 'text-amber-400' : ''}`}
            >
              {t(saved.isSaved(word) ? 'missed.saved' : 'missed.save')}
            </Button>
          </li>
        ))}
      </ul>
      {more > 0 && (
        <p className="mt-2 text-center text-sm text-slate-400">
          {t('missed.more', { count: more })}
        </p>
      )}
    </section>
  );
};
