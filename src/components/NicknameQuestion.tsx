import { useDialog } from '../hooks/useDialog';
import { useI18n } from '../hooks/useI18n';
import { useNicknameQuestion } from '../hooks/useNicknameQuestion';
import { NICKNAME_MAX } from '../utils/identity';
import { Dialog } from './Dialog';

const HINT_ID = 'nickname-question-hint';
const ERROR_ID = 'nickname-question-error';

const FIELD =
  'h-11 w-full rounded-xl bg-slate-900 px-3 font-normal text-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60';

/**
 * Asked of a signed-in account without a nickname (made before sign-up asked for one, or with Google). Closing it or
 * "Later" asks again in the next tab; the nickname can also be set on the profile page.
 */
export const NicknameQuestion = () => {
  const { t } = useI18n();
  const question = useNicknameQuestion();
  const { dialogRef, focusRef, handleCancel } = useDialog<HTMLInputElement>(question.later);
  return (
    <Dialog
      title={t('nicknameAsk.title')}
      titleId="nickname-question-title"
      dialogRef={dialogRef}
      onCancel={handleCancel}
      onClose={question.later}
    >
      <form onSubmit={question.save} noValidate className="flex flex-col gap-3">
        <p className="text-slate-300">{t('nicknameAsk.text')}</p>
        <label className="flex flex-col gap-1 font-bold">
          {t('identity.nickname')}
          <input
            ref={focusRef}
            type="text"
            required
            autoComplete="off"
            maxLength={NICKNAME_MAX}
            aria-invalid={question.error !== null}
            aria-describedby={[HINT_ID, question.error ? ERROR_ID : null].filter(Boolean).join(' ')}
            value={question.nickname}
            onChange={(event) => question.change(event.target.value)}
            className={FIELD}
          />
        </label>
        <p id={HINT_ID} className="text-sm text-slate-400">
          {t('identity.nicknameHint')}
        </p>
        {question.error && (
          <p id={ERROR_ID} role="alert" className="text-sm text-red-400">
            {t(question.error)}
          </p>
        )}
        <div className="mt-1 flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={question.busy}
            className="btn h-11 rounded-full bg-amber-400 px-6 text-slate-900 disabled:opacity-60"
          >
            {t('nicknameAsk.save')}
          </button>
          <button type="button" onClick={question.later} className="btn h-11 rounded-full bg-slate-700 px-6">
            {t('nicknameAsk.later')}
          </button>
        </div>
      </form>
    </Dialog>
  );
};
