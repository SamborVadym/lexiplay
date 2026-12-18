import { Link } from 'react-router';
import { useI18n } from '../hooks/useI18n';

type Props = { className?: string };

/** A secondary "Home" button for the end of a game, so nobody has to scroll up to leave. */
export const HomeButton = ({ className = 'rounded-xl px-5 py-2.5 font-semibold' }: Props) => {
  const { t } = useI18n();
  return (
    <Link to="/" className={`btn btn-secondary text-center ${className}`}>
      {t('game.home')}
    </Link>
  );
};
