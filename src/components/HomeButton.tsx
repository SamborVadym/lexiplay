import { useI18n } from '../hooks/useI18n';
import type { ButtonSize } from '../types/button';
import { ButtonLink } from './Button';

type Props = { size?: ButtonSize };

/** A secondary "Home" button for the end of a game, so nobody has to scroll up to leave. */
export const HomeButton = ({ size }: Props) => {
  const { t } = useI18n();
  return (
    <ButtonLink to="/" variant="secondary" size={size}>
      {t('game.home')}
    </ButtonLink>
  );
};
