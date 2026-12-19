import { useI18n } from '../hooks/useI18n';
import type { CardBacksApi } from '../hooks/useCardBacks';
import { CARD_BACKS } from '../utils/backs';
import { cardClass } from '../../../utils/cardClass';

type Props = { backs: CardBacksApi };

/** The card backs: each achievement unlocks one; the player picks the back their cards show. */
export const CardBackPicker = ({ backs }: Props) => {
  const { t } = useI18n();
  return (
    <section aria-labelledby="card-backs-title" className={`${cardClass('panel')} flex w-full max-w-2xl flex-col gap-3`}>
      <h2 id="card-backs-title" className="text-lg font-bold text-slate-100">
        {t('backs.title')}
      </h2>
      <p className="text-sm text-slate-400">{backs.signedIn ? t('backs.text') : t('backs.signIn')}</p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {CARD_BACKS.map((back) => {
          const open = backs.unlocked.includes(back.id);
          const chosen = backs.picked === back.id;
          return (
            <li key={back.id}>
              <button
                type="button"
                data-testid={`back-${back.id}`}
                aria-pressed={chosen}
                disabled={!open}
                onClick={() => backs.pick(back.id)}
                className={`flex w-full flex-col items-center gap-1.5 rounded-2xl p-2 text-center ring-2 focus-visible:outline-2 focus-visible:outline-amber-300 disabled:cursor-not-allowed ${chosen ? 'ring-amber-400' : 'ring-transparent hover:ring-slate-600'}`}
              >
                <span
                  aria-hidden="true"
                  className={`flex aspect-[4/3] w-full items-center justify-center rounded-xl text-2xl font-black ring-1 ${back.className} ${open ? '' : 'opacity-35 grayscale'}`}
                >
                  {open ? back.symbol : '🔒'}
                </span>
                <span className="text-sm font-semibold text-slate-100">{t(`backs.${back.id}.name`)}</span>
                <span className="text-xs text-slate-400">{open ? t(chosen ? 'backs.chosen' : 'backs.pick') : t(`backs.${back.id}.goal`)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
