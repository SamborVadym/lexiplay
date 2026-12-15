import { useI18n } from '../hooks/useI18n';
import type { PasswordStrength } from '../types/validation';

type Props = { id: string; strength: PasswordStrength | null };

const COLOURS: Record<PasswordStrength, string> = { weak: 'text-red-400', fair: 'text-amber-300', strong: 'text-emerald-400' };

/** Under a new password: the rule, and how strong the typed password looks. */
export const PasswordHint = ({ id, strength }: Props) => {
  const { t } = useI18n();
  return (
    <p id={id} className="flex flex-wrap gap-x-3 text-sm font-normal text-slate-400">
      <span>{t('auth.passwordHint')}</span>
      {strength && <output className={COLOURS[strength]}>{t(`auth.strength.${strength}`)}</output>}
    </p>
  );
};
