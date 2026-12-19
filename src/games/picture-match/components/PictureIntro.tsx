import { Button } from '../../../components/Button';
import { Chip } from '../../../components/Chip';
import { useI18n } from '../hooks/useI18n';
import type { PictureGroup, PictureSettings } from '../types/picture';
import { GROUPS } from '../utils/settings';

type Props = {
  settings: PictureSettings;
  loading: boolean;
  onGroup: (group: PictureGroup) => void;
  onSound: () => void;
  onStart: () => void;
};

export const PictureIntro = ({ settings, loading, onGroup, onSound, onStart }: Props) => {
  const { t } = useI18n();
  return (
    <section className="flex flex-col items-start gap-5">
      <p className="max-w-xl text-lg text-slate-300">{t('intro.text')}</p>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold uppercase tracking-wide text-lime-300">{t('intro.group')}</legend>
        <div className="flex flex-wrap gap-2">
          {GROUPS.map((group) => (
            <Chip key={group} active={settings.group === group} onClick={() => onGroup(group)}>
              {t(`intro.group.${group}`)}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold uppercase tracking-wide text-lime-300">{t('intro.sound')}</legend>
        <Chip active={settings.sound} onClick={onSound}>
          {settings.sound ? t('intro.soundOn') : t('intro.soundOff')}
        </Chip>
      </fieldset>
      <Button size="lg" disabled={loading} onClick={onStart}>
        {loading ? t('intro.loading') : t('intro.start')}
      </Button>
    </section>
  );
};
