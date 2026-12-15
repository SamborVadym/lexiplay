import { KeyboardHeatmap } from './KeyboardHeatmap';
import type { KeyHeatRows } from '../types/keyboard';
import type { MissedKey, MissedWord } from '../types/mistakes';
import { useI18n } from '../hooks/useI18n';

interface MistakesBreakdownProps {
  missedWords: readonly MissedWord[];
  missedKeys: readonly MissedKey[];
  keyHeat: KeyHeatRows;
  onPractice: () => void;
}

const chipClassName = 'rounded-md bg-slate-800 px-2 py-1 font-mono text-sm';

export const MistakesBreakdown = ({
  missedWords,
  missedKeys,
  keyHeat,
  onPractice,
}: MistakesBreakdownProps) => {
  const { t } = useI18n();
  return (
    <section aria-label={t('mistakes.title')} className="flex flex-col gap-4 rounded-lg bg-slate-800/50 p-4">
      {missedWords.length === 0 ? (
        <p className="text-emerald-400">{t('mistakes.none')}</p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h2 className="text-sm uppercase tracking-wide text-slate-500">{t('mistakes.letters')}</h2>
            <ul className="flex flex-wrap gap-2">
              {missedKeys.map(({ key, count }) => (
                <li key={key} className={chipClassName}>
                  <span className="text-rose-400">{key}</span>
                  <span className="text-slate-500"> ×{count}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="text-sm uppercase tracking-wide text-slate-500">{t('mistakes.words')}</h2>
            <ul className="flex flex-wrap gap-2">
              {missedWords.map(({ word, count }) => (
                <li key={word} className={chipClassName}>
                  <span className="text-slate-200">{word}</span>
                  {count > 1 && <span className="text-slate-500"> ×{count}</span>}
                </li>
              ))}
            </ul>
          </div>
          <KeyboardHeatmap rows={keyHeat} />
          <button
            type="button"
            onClick={onPractice}
            className="self-start rounded-md bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-300 focus:outline-2 focus:outline-offset-2 focus:outline-amber-400"
          >
            {t('mistakes.practice')}
          </button>
        </>
      )}
    </section>
  );
};
