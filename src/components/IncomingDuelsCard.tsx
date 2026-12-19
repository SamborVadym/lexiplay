import { Link } from 'react-router';
import { useI18n } from '../hooks/useI18n';
import { useIncomingDuels } from '../hooks/useIncomingDuels';
import { DuelList } from './DuelList';
import { cardClass } from '../utils/cardClass';

/** At the top of the home page, signed in: duels another player invited you to, or that wait for your turn. */
export const IncomingDuelsCard = () => {
  const { t } = useI18n();
  const { items, more, avatarOf } = useIncomingDuels();
  if (items.length === 0) return null;
  return (
    <section aria-label={t('duels.incoming')} className={`${cardClass('panel')} flex w-full flex-col gap-3 text-left ring-2 ring-amber-400`}>
      <h2 className="text-lg font-extrabold text-amber-400">{t('duels.incoming')}</h2>
      <DuelList items={items} avatarOf={avatarOf} />
      {more && (
        <Link to="/duels?filter=waiting" className="font-bold text-amber-400 underline-offset-4 hover:underline">
          {t('duels.incomingAll')}
        </Link>
      )}
    </section>
  );
};
