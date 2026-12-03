import React, { useCallback, useEffect, useState } from 'react';
import { AppRoute, Header } from './components/Header';
import { PracticeLaunchConfig, PracticeView } from './components/PracticeView';
import { LibraryView } from './components/LibraryView';
import { StatsView } from './components/StatsView';
import { GuideView } from './components/GuideView';
import {
  createDefaultState,
  CustomEntry,
  loadState,
  PersistedState,
  recordJamoHit,
  recordJamoMiss,
  saveState,
  SessionRecord,
  updateStreak,
  UserSettings,
} from './services/storage';

function parseHashRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (hash === 'library' || hash === 'stats' || hash === 'guide') return hash;
  return 'practice';
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [launchConfig, setLaunchConfig] = useState<PracticeLaunchConfig>({
    mode: 'adaptive',
    nonce: 1,
  });

  // Sync theme to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
  }, [state.settings.theme]);

  // Persist state on change
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Hash routing (matching type.review/#/practice style)
  useEffect(() => {
    if (!window.location.hash) {
      window.location.hash = '#/practice';
    }
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    window.location.hash = `#/${next}`;
    setRoute(next);
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleRecordHit = useCallback((jamo: string, latencyMs: number) => {
    setState((prev) => ({
      ...prev,
      jamoStats: recordJamoHit(prev.jamoStats, jamo, latencyMs),
    }));
  }, []);

  const handleRecordMiss = useCallback((expectedJamo: string, typedSymbol: string) => {
    setState((prev) => ({
      ...prev,
      jamoStats: recordJamoMiss(prev.jamoStats, expectedJamo, typedSymbol),
    }));
  }, []);

  const handleCompleteSession = useCallback((record: SessionRecord) => {
    setState((prev) => ({
      ...prev,
      sessions: [record, ...prev.sessions].slice(0, 150),
      streak: updateStreak(prev.streak, record.durationSec),
    }));
  }, []);

  const handleSaveCustom = useCallback((entries: CustomEntry[]) => {
    setState((prev) => ({ ...prev, customEntries: entries }));
  }, []);

  const handleResetStats = useCallback(() => {
    setState((prev) => ({
      ...createDefaultState(),
      settings: prev.settings,
      customEntries: prev.customEntries,
    }));
  }, []);

  const launchPractice = useCallback(
    (cfg: Omit<PracticeLaunchConfig, 'nonce'>) => {
      setLaunchConfig({ ...cfg, nonce: Date.now() });
      navigate('practice');
    },
    [navigate]
  );

  return (
    <div className="app-shell">
      <Header
        route={route}
        onNavigate={navigate}
        settings={state.settings}
        onUpdateSettings={updateSettings}
      />

      <main className="main-content">
        {route === 'practice' && (
          <PracticeView
            settings={state.settings}
            jamoStats={state.jamoStats}
            customEntries={state.customEntries}
            launchConfig={launchConfig}
            onUpdateSettings={updateSettings}
            onRecordHit={handleRecordHit}
            onRecordMiss={handleRecordMiss}
            onCompleteSession={handleCompleteSession}
            onGoStats={() => navigate('stats')}
            onGoLibrary={() => navigate('library')}
          />
        )}

        {route === 'library' && (
          <LibraryView
            customEntries={state.customEntries}
            onSaveCustomEntries={handleSaveCustom}
            onLaunchDeck={(deckId) => launchPractice({ mode: 'deck', deckId })}
            onLaunchSentencePack={(sentencePackId) =>
              launchPractice({ mode: 'sentence', sentencePackId })
            }
            onLaunchCustom={() => launchPractice({ mode: 'custom' })}
          />
        )}

        {route === 'stats' && (
          <StatsView
            state={state}
            onDrillWeakKeys={(jamos) =>
              launchPractice({ mode: 'weak', focusJamos: jamos })
            }
            onResetStats={handleResetStats}
          />
        )}

        {route === 'guide' && (
          <GuideView
            onStartStage={(stage) => {
              updateSettings({ selectedStage: stage });
              launchPractice({ mode: 'adaptive' });
            }}
          />
        )}
      </main>
    </div>
  );
};

export default App;
