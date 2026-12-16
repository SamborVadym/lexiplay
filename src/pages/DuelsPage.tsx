import { BackButton } from '../components/BackButton';
import { DuelList } from '../components/DuelList';
import { useDuelsPage } from '../hooks/useDuelsPage';
import { useI18n } from '../hooks/useI18n';
import { useStartFilter } from '../hooks/useStartFilter';
import { DUEL_FILTERS } from '../utils/duelRecord';

const chip = (active: boolean) =>
  `rounded-full px-3 py-1 text-sm font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60 ${
    active ? 'bg-amber-400 text-slate-900' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
  }`;

/** "All duels": every duel of the player, filtered, a page at a time. */
export const DuelsPage = () => {
  const { t } = useI18n();
  const duels = useDuelsPage(useStartFilter());
  const { record } = duels;
  return (
    <article className="flex flex-col gap-6 py-8">
      <div className="self-start">
        <BackButton />
      </div>
      <h1 className="text-3xl font-extrabold text-slate-100">{t('duelsPage.title')}</h1>
      {!duels.available && <p className="text-slate-400">{t('duelsPage.signIn')}</p>}
      {duels.available && (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">{t('duelsPage.filters')}</legend>
          {DUEL_FILTERS.map((filter) => (
            <button key={filter} type="button" aria-pressed={duels.filter === filter} onClick={() => duels.choose(filter)} className={chip(duels.filter === filter)}>
              {t(`duelsPage.filter.${filter}`)}
            </button>
          ))}
        </fieldset>
      )}
      {duels.loading && <output className="text-slate-400">{t('duelsPage.loading')}</output>}
      {duels.available && !duels.loading && !record && (
        <p role="alert" className="text-rose-400">
          {t('duelsPage.failed')}
        </p>
      )}
      {record && record.items.length === 0 && <p className="text-slate-400">{t('duelsPage.empty')}</p>}
      {record && record.items.length > 0 && <DuelList items={record.items} avatarOf={duels.avatarOf} />}
      {record && duels.pages > 1 && (
        <nav aria-label={t('duelsPage.pages')} className="flex items-center gap-4">
          <button type="button" disabled={duels.page === 1} onClick={duels.previous} className="btn btn-secondary rounded-xl px-4 py-2 disabled:opacity-50">
            {t('duelsPage.previous')}
          </button>
          <span className="text-slate-300">{t('duelsPage.page', { page: duels.page, pages: duels.pages })}</span>
          <button type="button" disabled={duels.page === duels.pages} onClick={duels.next} className="btn btn-secondary rounded-xl px-4 py-2 disabled:opacity-50">
            {t('duelsPage.next')}
          </button>
        </nav>
      )}
    </article>
  );
};
