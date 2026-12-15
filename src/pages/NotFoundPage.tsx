import { Link } from 'react-router';
import { useI18n } from '../hooks/useI18n';

export const NotFoundPage = () => {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-start gap-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-100">{t('notFound.title')}</h1>
      <p className="text-slate-300">{t('notFound.text')}</p>
      <Link to="/" className="btn rounded-2xl bg-amber-400 px-6 py-3 text-slate-900 hover:brightness-110">
        {t('notFound.home')}
      </Link>
    </div>
  );
};
