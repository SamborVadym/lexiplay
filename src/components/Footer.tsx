import { useI18n } from '../hooks/useI18n';

export const Footer = () => {
  const { t } = useI18n();
  return <footer className="py-8 text-center text-sm text-slate-400">{t('footer.text')}</footer>;
};
