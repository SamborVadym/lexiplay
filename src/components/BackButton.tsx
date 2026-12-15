import { useGoBack } from '../hooks/useGoBack';
import { useI18n } from '../hooks/useI18n';

/** "← Back": the previous page, or the home page when there is none. */
export const BackButton = () => {
  const { t } = useI18n();
  const goBack = useGoBack();
  return (
    <button
      type="button"
      onClick={goBack}
      className="back-link"
    >
      {t('profile.back')}
    </button>
  );
};
