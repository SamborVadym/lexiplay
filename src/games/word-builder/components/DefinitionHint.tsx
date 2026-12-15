import { useHelp, useLearner } from '../hooks/useLearner';
import { useDefinitionHint } from '../hooks/useDefinitionHint';
import type { HintState } from '../types/definitions';
import { useI18n } from '../hooks/useI18n';

type Props = { word: string; large?: boolean };

const Content = ({ state }: { state: HintState }) => {
  const { t } = useI18n();
  switch (state.status) {
    case 'found':
      return (
        <>
          {state.entries.map((entry) => (
            <p key={entry.partOfSpeech + entry.text} className="mb-1 last:mb-0">
              {entry.partOfSpeech !== '' && <em className="mr-1 text-amber-300">{entry.partOfSpeech}</em>}
              {entry.text}
            </p>
          ))}
        </>
      );
    case 'missing':
      return <p>{t('hint.missing')}</p>;
    case 'unavailable':
      return <p>{t('hint.unavailable')}</p>;
    default:
      return <p>{t('hint.loading')}</p>;
  }
};

export const DefinitionHint = ({ word, large = false }: Props) => {
  const hint = useDefinitionHint(word, useHelp());
  const { translates } = useLearner();
  const { t } = useI18n();
  return (
    <span className="relative ml-1.5 inline-flex align-middle">
      <button
        ref={hint.buttonRef}
        type="button"
        aria-label={t(translates ? 'hint.translationOf' : 'hint.definitionOf', { word })}
        aria-describedby={hint.open ? hint.id : undefined}
        onMouseEnter={hint.show}
        onMouseLeave={hint.hide}
        onFocus={hint.show}
        onBlur={hint.hide}
        onClick={hint.show}
        onKeyDown={hint.handleKeyDown}
        className={`inline-flex ${large ? 'h-7 w-7' : 'h-5 w-5'} items-center justify-center rounded-full border border-current/40 text-current opacity-70 hover:bg-white/10 hover:opacity-100 focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-amber-300`}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true" className={`${large ? 'h-5 w-5' : 'h-3.5 w-3.5'} fill-none stroke-current`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7.5 7.5a2.5 2.5 0 1 1 3.6 2.25c-.7.35-1.1.9-1.1 1.75" />
          <circle cx="10" cy="14.6" r="0.6" fill="currentColor" />
        </svg>
      </button>
      {hint.open && (
        <span
          role="tooltip"
          id={hint.id}
          style={{ top: hint.position.top, left: hint.position.left }}
          className="fixed z-50 w-64 -translate-x-1/2 rounded-lg bg-slate-700 p-3 text-left text-sm font-normal normal-case text-slate-100 shadow-lg ring-1 ring-slate-600"
        >
          <Content state={hint.state} />
        </span>
      )}
    </span>
  );
};
