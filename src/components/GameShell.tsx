import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useI18n } from '../hooks/useI18n';

type Props = { children: ReactNode };

/** What every game page has around the game: a link back to the home page. */
export const GameShell = ({ children }: Props) => {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-6">
      <Link to="/" className="w-fit rounded-xl font-bold text-amber-400 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60">
        {t('game.back')}
      </Link>
      {children}
    </div>
  );
};
