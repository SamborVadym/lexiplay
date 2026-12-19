import { useI18n } from '../../hooks/useI18n';
import type { Role } from '../../types/role';
import { ROLES } from '../../utils/role';
import { cardClass } from '../../utils/cardClass';

type Props = { value: Role; onChange: (role: Role) => void; disabled?: boolean; legend: string };

export const ROLE_ICONS: Readonly<Record<Role, string>> = { student: '🎓', teacher: '🧑‍🏫' };

/** "I want to learn" or "I'm a teacher", as two big radio cards. */
export const RolePicker = ({ value, onChange, disabled = false, legend }: Props) => {
  const { t } = useI18n();
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-2">
      <legend className="mb-2 font-bold">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {ROLES.map((role) => (
          <label
            key={role}
            className={`${cardClass('tile')} flex cursor-pointer items-start gap-3 ring-2 ring-transparent has-checked:ring-amber-400 has-focus-visible:ring-amber-300/60`}
          >
            <input
              type="radio"
              name="role"
              value={role}
              checked={value === role}
              onChange={() => onChange(role)}
              className="mt-1 accent-amber-400"
            />
            <span className="font-bold">
              {t(`role.${role}`)} <span aria-hidden="true">{ROLE_ICONS[role]}</span>
              <span className="block text-sm font-normal text-slate-400">{t(`role.${role}.hint`)}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};
