import { NAME_MAX } from '../utils/identity';
import { useGuestPlay } from '../hooks/useGuestPlay';
import { useI18n } from '../hooks/useI18n';
import { guestProblemKey } from '../utils/guest';
import { Button } from './Button';
import { Alert } from './Alert';
import { TextInput } from './Field';
import { cardClass } from '../utils/cardClass';

const PROBLEM_ID = 'guest-problem';

/** On a duel link (any game), signed out: type a name and play without an account. */
export const GuestPlay = () => {
  const { t } = useI18n();
  const guest = useGuestPlay();
  return (
    <form onSubmit={guest.submit} noValidate className={`${cardClass('note')} flex w-full flex-col gap-3 text-left`} data-testid="guest-play">
      <label className="flex flex-col gap-1 font-semibold text-slate-100">
        {t('guest.label')}
        <TextInput
          type="text"
          value={guest.name}
          maxLength={NAME_MAX}
          autoComplete="name"
          aria-invalid={guest.nameProblem}
          aria-describedby={guest.problem ? PROBLEM_ID : undefined}
          onChange={(event) => guest.setName(event.target.value)}
        />
      </label>
      {guest.problem && (
        <Alert id={PROBLEM_ID}>
          {t(guestProblemKey(guest.problem))}
        </Alert>
      )}
      <Button type="submit" disabled={guest.busy} size="lg">
        {t('guest.play')}
      </Button>
    </form>
  );
};
