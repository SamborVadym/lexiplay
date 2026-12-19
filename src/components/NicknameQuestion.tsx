import { useDialog } from '../hooks/useDialog';
import { useI18n } from '../hooks/useI18n';
import { useNicknameQuestion } from '../hooks/useNicknameQuestion';
import { NICKNAME_MAX } from '../utils/identity';
import { Dialog } from './Dialog';
import { Button } from './Button';
import { Alert } from './Alert';
import { TextInput } from './Field';

const HINT_ID = 'nickname-question-hint';
const ERROR_ID = 'nickname-question-error';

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
          <TextInput
            ref={focusRef}
            type="text"
            required
            autoComplete="off"
            maxLength={NICKNAME_MAX}
            aria-invalid={question.error !== null}
            aria-describedby={[HINT_ID, question.error ? ERROR_ID : null].filter(Boolean).join(' ')}
            value={question.nickname}
            onChange={(event) => question.change(event.target.value)}
          />
        </label>
        <p id={HINT_ID} className="text-sm text-slate-400">
          {t('identity.nicknameHint')}
        </p>
        {question.error && (
          <Alert id={ERROR_ID} className="text-sm">
            {t(question.error)}
          </Alert>
        )}
        <div className="mt-1 flex flex-wrap gap-2">
          <Button type="submit" disabled={question.busy}>
            {t('nicknameAsk.save')}
          </Button>
          <Button type="button" onClick={question.later} variant="quiet">
            {t('nicknameAsk.later')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
