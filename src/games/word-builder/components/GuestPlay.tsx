import { NAME_MAX } from '../../../utils/identity';
import { useGuestPlay } from '../hooks/useGuestPlay';
import { useI18n } from '../hooks/useI18n';
import { guestProblemKey } from '../utils/guest';
import { Button } from '../../../components/Button';

const PROBLEM_ID = 'guest-problem';

/** On a duel link, signed out: type a name and play without an account. */
export const GuestPlay = () => {
  const { t } = useI18n();
  const guest = useGuestPlay();
  return (
    <form onSubmit={guest.submit} noValidate className="flex w-full flex-col gap-3 rounded-xl bg-slate-800/60 p-4 text-left" data-testid="guest-play">
      <label className="flex flex-col gap-1 font-semibold text-slate-100">
        {t('duel.guest.label')}
        <input
          type="text"
          value={guest.name}
          maxLength={NAME_MAX}
          autoComplete="name"
          aria-invalid={guest.nameProblem}
          aria-describedby={guest.problem ? PROBLEM_ID : undefined}
          onChange={(event) => guest.setName(event.target.value)}
          className="h-11 rounded-lg bg-slate-900 px-3 font-normal text-slate-100"
        />
      </label>
      {guest.problem && (
        <p id={PROBLEM_ID} role="alert" className="text-rose-400">
          {t(guestProblemKey(guest.problem))}
        </p>
      )}
      <Button type="submit" disabled={guest.busy} size="lg">
        {t('duel.guest.play')}
      </Button>
    </form>
  );
};
