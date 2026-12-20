import { useCallback, useEffect, useState } from 'react';
import { ActiveTab, GamePhase, SessionRecord, TestConfig } from './types';
import { pickRandomWords } from './data/words';
import { soundFX } from './utils/audio';
import {
  evaluateSession,
  loadSavedConfig,
  loadSessions,
  saveConfig,
  saveSessions,
} from './utils/scoring';
import { TitleScreen } from './components/TitleScreen';
import { PresentationScreen } from './components/PresentationScreen';
import { RecallScreen } from './components/RecallScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { HistoryView } from './components/HistoryView';
import { ScienceView } from './components/ScienceView';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('test');
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [config, setConfig] = useState<TestConfig>(() => loadSavedConfig());
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions());

  const [currentWords, setCurrentWords] = useState<string[]>([]);
  const [lastWords, setLastWords] = useState<string[]>([]);
  const [isPaused, setIsPaused] = useState(false);

  const [activeResult, setActiveResult] = useState<SessionRecord | null>(null);
  const [isHistoricalView, setIsHistoricalView] = useState(false);

  // Keep Web Audio engine synchronized with saved sound preference
  useEffect(() => {
    soundFX.setEnabled(config.soundEnabled);
    saveConfig(config);
  }, [config]);

  const startNewRound = useCallback(() => {
    soundFX.unlock();
    soundFX.playButtonClick();
    const nextWords = pickRandomWords(config.wordCount, lastWords);
    setCurrentWords(nextWords);
    setLastWords(nextWords);
    setIsPaused(false);
    setActiveResult(null);
    setIsHistoricalView(false);
    setActiveTab('test');
    setPhase('COUNTDOWN');
  }, [config.wordCount, lastWords]);

  const handleCountdownDone = useCallback(() => {
    setPhase('PRESENTING');
  }, []);

  const handlePresentationComplete = useCallback(() => {
    setIsPaused(false);
    setPhase('RECALL');
  }, []);

  const handleTogglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  const handleToggleSound = useCallback(() => {
    setConfig((prev) => {
      const nextEnabled = !prev.soundEnabled;
      soundFX.setEnabled(nextEnabled);
      if (nextEnabled) {
        soundFX.unlock();
        soundFX.playButtonClick();
      }
      return { ...prev, soundEnabled: nextEnabled };
    });
  }, []);

  const handleRecallSubmit = useCallback(
    (entries: string[], recallDurationSec: number) => {
      const record = evaluateSession(currentWords, entries, config, recallDurationSec);
      const updated = [record, ...sessions].slice(0, 50);
      setSessions(updated);
      saveSessions(updated);
      setActiveResult(record);
      setIsHistoricalView(false);
      setPhase('RESULTS');
      soundFX.playResultsChord(record.accuracy);
    },
    [currentWords, config, sessions]
  );

  const handleInspectSession = useCallback((session: SessionRecord) => {
    setActiveResult(session);
    setIsHistoricalView(true);
    setActiveTab('test');
    setPhase('RESULTS');
  }, []);

  const handleClearHistory = useCallback(() => {
    setSessions([]);
    saveSessions([]);
  }, []);

  const handleTabClick = (tab: ActiveTab) => {
    soundFX.playButtonClick();
    if (tab !== 'test' && (phase === 'COUNTDOWN' || phase === 'PRESENTING')) {
      setIsPaused(true);
    } else if (tab === 'test' && phase === 'COUNTDOWN') {
      setIsPaused(false);
    }
    setActiveTab(tab);
    if (tab === 'test' && isHistoricalView) {
      setIsHistoricalView(false);
      setPhase('TITLE');
    }
  };

  const handleCancelToTitle = useCallback(() => {
    setIsPaused(false);
    setIsHistoricalView(false);
    setActiveTab('test');
    setPhase('TITLE');
  }, []);

  const topActionLabel =
    activeTab === 'test' && (phase === 'RESULTS' || phase === 'PRESENTING' || phase === 'COUNTDOWN' || phase === 'RECALL')
      ? 'New Test'
      : 'Start Test';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-20 bg-chassis/95 backdrop-blur-xs border-b border-line">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Single-line wordmark */}
          <button
            type="button"
            onClick={handleCancelToTitle}
            className="font-display text-base sm:text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0 hover:text-signal transition-colors"
          >
            Serial Recall
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="flex items-center gap-4 sm:gap-7 text-xs sm:text-sm font-medium">
            {([
              { id: 'test', label: 'Test' },
              { id: 'history', label: 'History' },
              { id: 'science', label: 'Science' },
            ] as const).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-ink border-signal'
                      : 'text-ink-muted border-transparent hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={startNewRound}
              className="retro-key-primary px-3 sm:px-4 py-2 text-xs sm:text-sm font-display font-semibold bg-signal text-white rounded-md whitespace-nowrap shrink-0"
            >
              {topActionLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeTab === 'history' && (
          <HistoryView
            sessions={sessions}
            onInspectSession={handleInspectSession}
            onClearHistory={handleClearHistory}
            onStartNewTest={startNewRound}
          />
        )}

        {activeTab === 'science' && <ScienceView onStartTest={startNewRound} />}

        {(phase === 'COUNTDOWN' || phase === 'PRESENTING') && (
          <div className={activeTab === 'test' ? undefined : 'hidden'}>
            <PresentationScreen
              words={currentWords}
              intervalSeconds={config.intervalSeconds}
              soundEnabled={config.soundEnabled}
              isCountdown={phase === 'COUNTDOWN'}
              isPaused={isPaused}
              onCountdownDone={handleCountdownDone}
              onComplete={handlePresentationComplete}
              onTogglePause={handleTogglePause}
              onRestart={startNewRound}
              onToggleSound={handleToggleSound}
              onCancelToTitle={handleCancelToTitle}
            />
          </div>
        )}

        {activeTab === 'test' && (
          <>
            {phase === 'TITLE' && (
              <TitleScreen
                config={config}
                onChangeConfig={setConfig}
                onStart={startNewRound}
                sessions={sessions}
                onInspectSession={handleInspectSession}
              />
            )}

            {phase === 'RECALL' && (
              <RecallScreen
                totalWords={currentWords.length}
                allowCloseSpelling={config.allowCloseSpelling}
                onSubmit={handleRecallSubmit}
                onRestart={startNewRound}
              />
            )}

            {phase === 'RESULTS' && activeResult && (
              <ResultsScreen
                session={activeResult}
                allSessions={sessions}
                isHistoricalView={isHistoricalView}
                onPlayAgain={startNewRound}
                onBackToSetup={handleCancelToTitle}
                onBackToHistory={() => {
                  setIsHistoricalView(false);
                  setActiveTab('history');
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet minimal footer */}
      <footer className="border-t border-line mt-auto">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-ink-muted font-mono">
          <span>Serial Recall</span>
          <span>Scores saved locally in your browser</span>
        </div>
      </footer>
    </div>
  );
}
