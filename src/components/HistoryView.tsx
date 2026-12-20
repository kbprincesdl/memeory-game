import React, { useMemo, useState } from 'react';
import { ArrowRight, Play, Trash2 } from 'lucide-react';
import { SessionRecord } from '../types';
import { formatShortDate } from '../utils/scoring';
import { soundFX } from '../utils/audio';

interface HistoryViewProps {
  sessions: SessionRecord[];
  onInspectSession: (session: SessionRecord) => void;
  onClearHistory: () => void;
  onStartNewTest: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions,
  onInspectSession,
  onClearHistory,
  onStartNewTest,
}) => {
  const [confirmingClear, setConfirmingClear] = useState(false);

  const averages = useMemo(() => {
    if (sessions.length === 0) return null;
    const avg = (vals: number[]) =>
      Math.round(vals.reduce((sum, n) => sum + n, 0) / vals.length);

    return {
      overall: avg(sessions.map((s) => s.accuracy)),
      first: avg(sessions.map((s) => s.zones.first.percentage)),
      middle: avg(sessions.map((s) => s.zones.middle.percentage)),
      last: avg(sessions.map((s) => s.zones.last.percentage)),
      bestScore: Math.max(...sessions.map((s) => s.accuracy)),
    };
  }, [sessions]);

  if (sessions.length === 0) {
    return (
      <div className="animate-panel-in max-w-2xl mx-auto bg-surface border border-line rounded-lg p-8 sm:p-10 text-center space-y-4 retro-chassis-shadow">
        <h1 className="text-2xl font-bold text-ink">No saved sessions yet</h1>
        <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
          Complete a memory test to save your score and track whether you consistently recall
          first, middle, or last words best. All results stay in your browser.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onStartNewTest}
            className="retro-key-primary inline-flex items-center gap-2 bg-signal text-white font-display font-semibold text-sm px-6 py-3 rounded-md whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>Start First Test</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-panel-in space-y-8">
      {/* Header + Lifetime averages */}
      <section className="bg-surface border border-line rounded-lg p-6 sm:p-8 retro-chassis-shadow space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Session History
            </h1>
            <p className="text-sm text-ink-muted">
              Stored locally in your browser · {sessions.length} completed test
              {sessions.length === 1 ? '' : 's'}
            </p>
          </div>

          {!confirmingClear ? (
            <button
              type="button"
              onClick={() => {
                soundFX.playButtonClick();
                setConfirmingClear(true);
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-signal transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Clear history</span>
            </button>
          ) : (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-ink-muted">Delete all saved runs?</span>
              <button
                type="button"
                onClick={() => {
                  soundFX.playKeyRemove();
                  setConfirmingClear(false);
                  onClearHistory();
                }}
                className="font-semibold text-signal hover:underline whitespace-nowrap"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playButtonClick();
                  setConfirmingClear(false);
                }}
                className="text-ink-muted hover:text-ink whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {averages && (
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-line pt-6 gap-y-5 lg:gap-y-0 lg:divide-x divide-line">
            <div className="lg:pr-6 space-y-1">
              <p className="text-xs font-mono text-ink-muted">Average accuracy</p>
              <p className="text-3xl font-mono font-semibold text-ink tabular-nums">
                {averages.overall}%
              </p>
              <p className="text-xs font-mono text-ink-muted tabular-nums">
                Best run: {averages.bestScore}%
              </p>
            </div>
            <div className="lg:px-6 space-y-1">
              <p className="text-xs font-mono text-ink-muted">First avg (Primacy)</p>
              <p className="text-3xl font-mono font-semibold text-ink tabular-nums">
                {averages.first}%
              </p>
              <p className="text-xs font-mono text-ink-muted">Opening words</p>
            </div>
            <div className="lg:px-6 space-y-1">
              <p className="text-xs font-mono text-ink-muted">Middle avg</p>
              <p className="text-3xl font-mono font-semibold text-ink tabular-nums">
                {averages.middle}%
              </p>
              <p className="text-xs font-mono text-ink-muted">Center words</p>
            </div>
            <div className="lg:pl-6 space-y-1">
              <p className="text-xs font-mono text-ink-muted">Last avg (Recency)</p>
              <p className="text-3xl font-mono font-semibold text-ink tabular-nums">
                {averages.last}%
              </p>
              <p className="text-xs font-mono text-ink-muted">Closing words</p>
            </div>
          </div>
        )}
      </section>

      {/* Sessions Table */}
      <section className="bg-surface border border-line rounded-lg overflow-hidden retro-chassis-shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-chassis border-b border-line text-xs font-mono text-ink-muted">
                <th className="py-3 px-5 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Setup</th>
                <th className="py-3 px-4 font-medium">Score</th>
                <th className="py-3 px-4 font-medium">First / Mid / Last</th>
                <th className="py-3 px-4 font-medium">Observed pattern</th>
                <th className="py-3 px-5 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {sessions.map((session) => (
                <tr
                  key={session.id}
                  className="hover:bg-chassis/50 transition-colors"
                >
                  <td className="py-3.5 px-5 font-mono text-xs text-ink-muted whitespace-nowrap tabular-nums">
                    {formatShortDate(session.timestamp)}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-ink whitespace-nowrap tabular-nums">
                    {session.config.wordCount}w · {session.config.intervalSeconds}s
                  </td>
                  <td className="py-3.5 px-4 font-mono font-semibold text-ink whitespace-nowrap tabular-nums">
                    {session.recalledCount}/{session.totalWords}{' '}
                    <span className="font-normal text-ink-muted">({session.accuracy}%)</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-ink whitespace-nowrap tabular-nums">
                    {session.zones.first.percentage}% / {session.zones.middle.percentage}% /{' '}
                    {session.zones.last.percentage}%
                  </td>
                  <td className="py-3.5 px-4 text-ink max-w-[260px] truncate">
                    {session.pattern.title}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playButtonClick();
                        onInspectSession(session);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-signal hover:underline"
                    >
                      <span>Open chart</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
