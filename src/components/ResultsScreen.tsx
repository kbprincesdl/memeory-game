import React from 'react';
import { ArrowLeft, Play, Settings2 } from 'lucide-react';
import { SessionRecord } from '../types';
import { formatShortDate } from '../utils/scoring';
import { soundFX } from '../utils/audio';
import { SerialPositionChart } from './SerialPositionChart';

interface ResultsScreenProps {
  session: SessionRecord;
  allSessions: SessionRecord[];
  isHistoricalView?: boolean;
  onPlayAgain: () => void;
  onBackToSetup: () => void;
  onBackToHistory?: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  session,
  allSessions,
  isHistoricalView = false,
  onPlayAgain,
  onBackToSetup,
  onBackToHistory,
}) => {
  const zones = [session.zones.first, session.zones.middle, session.zones.last];
  const maxPct = Math.max(
    session.zones.first.percentage,
    session.zones.middle.percentage,
    session.zones.last.percentage
  );

  return (
    <div className="animate-panel-in space-y-8">
      {/* Top verdict banner + primary actions */}
      <section className="bg-surface border border-line rounded-lg p-6 sm:p-8 retro-chassis-shadow space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-ink-muted tabular-nums">
              <span>{isHistoricalView ? 'Saved session' : 'Test complete'}</span>
              <span aria-hidden="true">·</span>
              <span>{formatShortDate(session.timestamp)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {session.config.wordCount} words at {session.config.intervalSeconds}s gap
              </span>
              <span aria-hidden="true">·</span>
              <span>Recall took {session.recallDurationSec}s</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              {session.pattern.title}
            </h1>
            <p className="text-base text-ink-muted leading-relaxed">
              {session.pattern.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isHistoricalView && onBackToHistory && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playButtonClick();
                  onBackToHistory();
                }}
                className="retro-key-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-chassis text-ink border border-line-strong rounded-md hover:bg-chassis-deep whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>History</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundFX.playButtonClick();
                onBackToSetup();
              }}
              className="retro-key-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-surface text-ink border border-line-strong rounded-md hover:bg-chassis-deep whitespace-nowrap"
            >
              <Settings2 className="w-4 h-4 shrink-0" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="retro-key-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-display font-semibold bg-signal text-white rounded-md whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Play Again</span>
            </button>
          </div>
        </div>

        {/* Hairline-divided 4-column summary strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-line pt-6 gap-y-5 lg:gap-y-0 lg:divide-x divide-line">
          <div className="lg:pr-6 space-y-1">
            <p className="text-xs font-mono text-ink-muted">Total recalled</p>
            <p className="text-3xl font-mono font-semibold text-ink tabular-nums">
              {session.recalledCount}
              <span className="text-lg text-ink-muted font-normal"> / {session.totalWords}</span>
            </p>
            <p className="text-xs font-mono text-ink-muted tabular-nums">{session.accuracy}% overall</p>
          </div>

          {zones.map((zone) => {
            const isLeader = maxPct > 0 && zone.percentage === maxPct;
            return (
              <div key={zone.id} className="lg:px-6 last:lg:pr-0 space-y-1">
                <p className="text-xs font-mono text-ink-muted">
                  {zone.label} (pos {zone.rangeLabel})
                </p>
                <p
                  className={`text-3xl font-mono font-semibold tabular-nums ${
                    isLeader ? 'text-signal' : 'text-ink'
                  }`}
                >
                  {zone.percentage}%
                </p>
                <p className="text-xs font-mono text-ink-muted tabular-nums">
                  {zone.recalled} of {zone.total} recalled{isLeader ? ' · Best' : ''}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Serial Position Chart */}
      <SerialPositionChart session={session} allSessions={allSessions} />

      {/* 3-Column Word-by-Word Audit Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-ink">Word-by-word sequence breakdown</h2>
          <span className="text-xs font-mono text-ink-muted tabular-nums">
            Exact original order · {session.recalledCount} matched ·{' '}
            {session.totalWords - session.recalledCount} missed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {zones.map((zone) => {
            const zoneWords = session.words.filter((w) => w.zone === zone.id);
            return (
              <div
                key={zone.id}
                className="bg-surface border border-line rounded-lg overflow-hidden retro-chassis-shadow"
              >
                <div className="px-4 py-3 bg-chassis border-b border-line flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">
                    {zone.label} · {zone.rangeLabel}
                  </h3>
                  <span className="text-xs font-mono text-ink-muted tabular-nums">
                    {zone.recalled}/{zone.total} ({zone.percentage}%)
                  </span>
                </div>

                <ul className="divide-y divide-line">
                  {zoneWords.map((w) => (
                    <li
                      key={w.position}
                      className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs text-ink-muted tabular-nums shrink-0">
                          {String(w.position).padStart(2, '0')}
                        </span>
                        <span
                          className={`font-medium truncate ${
                            w.recalled ? 'text-ink' : 'text-ink-muted'
                          }`}
                        >
                          {w.word}
                        </span>
                      </div>

                      <div className="text-right shrink-0">
                        {w.recalled ? (
                          <span className="text-xs font-mono font-medium text-recalled tabular-nums">
                            ✓ {w.matchType === 'close' ? 'Close' : 'Hit'} · #{w.recallOrder}
                          </span>
                        ) : (
                          <span className="text-xs font-mono text-ink-muted">× Missed</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Honest Intrusion reporting */}
        {session.intrusions.length > 0 && (
          <div className="bg-surface border border-line rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-4 text-sm">
            <span className="font-mono text-xs text-ink-muted shrink-0 tabular-nums">
              Words not on the list ({session.intrusions.length}):
            </span>
            <span className="text-ink font-medium">{session.intrusions.join(', ')}</span>
          </div>
        )}
      </section>
    </div>
  );
};
