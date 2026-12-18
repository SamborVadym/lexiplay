import { Game } from './components/Game';
import { MyWordsButton } from './components/MyWordsButton';
import { MyWordsScreen } from './components/MyWordsScreen';
import { SettingsButton } from './components/SettingsButton';
import { SettingsScreen } from './components/SettingsScreen';
import { useI18n } from './hooks/useI18n';
import { LearnerContext } from './hooks/useLearner';
import { useApp } from './hooks/useApp';
import { CollectionContext } from './hooks/useCollection';
import { SavedWordsContext } from './hooks/useSavedWords';

/** Word Builder as a Sokeeable module: the theme and the interface language come from Sokeeable. */
export const WordBuilder = () => {
  const app = useApp();
  const { dictionary, settings } = app;
  const { t } = useI18n();

  return (
    <LearnerContext value={settings.level}>
    <SavedWordsContext value={app.savedWords}>
    <CollectionContext value={app.collection}>
    <div data-animations={settings.animations ? 'on' : 'off'} className="mx-auto flex w-full max-w-3xl flex-col items-center gap-8 pt-2 text-slate-100">
      {/* The buttons sit in their own columns beside the title, so a long title wraps instead of running under them. */}
      <header className="grid w-full grid-cols-[minmax(3.5rem,1fr)_auto_minmax(3.5rem,1fr)] items-center gap-2">
        <div className="justify-self-start">
          <MyWordsButton count={app.savedWords.words.length} disabled={app.playing} open={app.page === 'words'} onClick={app.toggleWords} />
        </div>
        <h1 translate="no" className="text-center text-3xl font-bold tracking-tight text-amber-400 sm:text-4xl">Word Builder</h1>
        <div className="justify-self-end">
          <SettingsButton disabled={app.playing} open={app.page === 'settings'} onClick={app.toggleSettings} />
        </div>
      </header>
      {app.page === 'settings' && (
        <SettingsScreen settings={settings} onChange={app.updateSettings} onBack={app.closePage} />
      )}
      {app.page === 'words' && <MyWordsScreen onBack={app.closePage} />}
      {app.page === 'game' && dictionary.status === 'loading' && <p className="text-slate-400">{t('app.loading')}</p>}
      {app.page === 'game' && dictionary.status === 'error' && (
        <p role="alert" className="text-rose-400">
          {t('app.dictionaryError')}
        </p>
      )}
      {dictionary.status === 'ready' && (
        // Stays mounted behind "My words", so the results you were looking at are still there when you come back.
        <div className={app.page === 'words' ? 'hidden' : 'contents'}>
          {app.page !== 'settings' && (
            <Game
              dictionary={dictionary.words}
              durationSeconds={settings.durationMinutes * 60}
              minLength={settings.minWordLength}
              sound={settings.sound}
              animations={settings.animations}
              onPlayingChange={app.onPlayingChange}
            />
          )}
        </div>
      )}
    </div>
    </CollectionContext>
    </SavedWordsContext>
    </LearnerContext>
  );
};
