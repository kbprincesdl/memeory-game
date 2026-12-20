import React from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { SessionRecord, TestConfig } from '../types';
import { soundFX } from '../utils/audio';

interface TitleScreenProps {
  config: TestConfig;
  onChangeConfig: (next: TestConfig) => void;
  onStart: () => void;
  sessions: SessionRecord[];
  onInspectSession: (session: SessionRecord) => void;
}

const WORD_COUNTS: Array<TestConfig['wordCount']> = [10, 15, 20];
const INTERVALS: Array<TestConfig['intervalSeconds']> = [3, 5, 7];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  config,
  onChangeConfig,
  onStart,
  sessions,
  onInspectSession,
}) => {
  const totalSeconds = config.wordCount * config.intervalSeconds;
  const totalTimeLabel =
    totalSeconds >= 60
      ? `${Math.floor(totalSeconds / 60)}m ${totalSeconds % 60 > 0 ? `${totalSeconds % 60}s` : ''}`.trim()
      : `${totalSeconds}s`;

  const handleCountChange = (wordCount: TestConfig['wordCount']) => {
    soundFX.unlock();
    soundFX.playButtonClick();
    onChangeConfig({ ...config, wordCount });
  };

  const handleIntervalChange = (intervalSeconds: TestConfig['intervalSeconds']) => {
    soundFX.unlock();
    soundFX.playButtonClick();
    onChangeConfig({ ...config, intervalSeconds });
  };

  const handleSoundToggle = () => {
    const nextEnabled = !config.soundEnabled;
    soundFX.setEnabled(nextEnabled);
    if (nextEnabled) {
      soundFX.unlock();
      soundFX.playButtonClick();
    }
    onChangeConfig({ ...config, soundEnabled: nextEnabled });
  };

  const handleSpellingToggle = () => {
    soundFX.unlock();
    soundFX.playButtonClick();
    onChangeConfig({ ...config, allowCloseSpelling: !config.allowCloseSpelling });
  };

  const latestSession = sessions[0] ?? null;

  return (
    <div className="animate-panel-in space-y-12">
      {/* Main 2-column setup deck */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Left: Intro & Controls */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-surface border border-line rounded-lg p-6 sm:p-8 retro-chassis-shadow">
          <div className="space-y-5">
            <p className="text-xs font-mono text-ink-muted tracking-wide">
              Serial position memory test · {config.wordCount} words · {config.intervalSeconds}s gap
            </p>
            <h1 className="text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.06] font-bold tracking-tight text-ink">
              How well do you remember start, middle, and end?
            </h1>
            <p className="text-base leading-relaxed text-ink-muted max-w-[60ch]">
              Watch {config.wordCount} random words appear one at a time, held for {config.intervalSeconds}{' '}
              seconds each. When the sequence stops, type every word you remember in any order to chart
              your serial position recall curve.
            </p>
          </div>

          {/* Interactive Settings Grid */}
          <div className="mt-8 pt-6 border-t border-line space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Word Count */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-ink-muted">
                  Words in sequence
                </label>
                <div
                  className="grid grid-cols-3 gap-1 p-1 bg-chassis border border-line rounded-md"
                  role="group"
                  aria-label="Words in sequence"
                >
                  {WORD_COUNTS.map((count) => {
                    const active = config.wordCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => handleCountChange(count)}
                        aria-pressed={active}
                        className={`py-2 px-3 text-sm font-mono font-medium rounded-sm whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-surface text-ink border border-line-strong shadow-xs'
                            : 'text-ink-muted hover:text-ink border border-transparent'
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gap Interval */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-ink-muted">
                  Gap per word
                </label>
                <div
                  className="grid grid-cols-3 gap-1 p-1 bg-chassis border border-line rounded-md"
                  role="group"
                  aria-label="Gap per word"
                >
                  {INTERVALS.map((sec) => {
                    const active = config.intervalSeconds === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => handleIntervalChange(sec)}
                        aria-pressed={active}
                        className={`py-2 px-3 text-sm font-mono font-medium rounded-sm whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-surface text-ink border border-line-strong shadow-xs'
                            : 'text-ink-muted hover:text-ink border border-transparent'
                        }`}
                      >
                        {sec}s
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Secondary switches */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
              <button
                type="button"
                onClick={handleSoundToggle}
                aria-pressed={config.soundEnabled}
                className="inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-signal transition-colors whitespace-nowrap"
              >
                {config.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-recalled shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 text-ink-muted shrink-0" />
                )}
                <span>Sound effects: {config.soundEnabled ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={handleSpellingToggle}
                aria-pressed={config.allowCloseSpelling}
                className="inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-signal transition-colors whitespace-nowrap"
              >
                <span
                  aria-hidden="true"
                  className={`inline-flex items-center justify-center w-4 h-4 rounded-xs border text-[10px] font-mono leading-none ${
                    config.allowCloseSpelling
                      ? 'bg-recalled border-recalled text-white'
                      : 'bg-surface border-line-strong text-transparent'
                  }`}
                >
                  ✓
                </span>
                <span>Allow 1-letter typos</span>
              </button>
            </div>

            {/* Primary CTA row */}
            <div className="flex flex-wrap items-center gap-4 pt-3">
              <button
                type="button"
                onClick={onStart}
                className="retro-key-primary inline-flex items-center justify-center gap-2.5 bg-signal text-white font-display font-semibold text-base px-7 py-3.5 rounded-md whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>Start Test</span>
              </button>
              <span className="text-sm text-ink-muted font-mono tabular-nums">
                Total time: {totalTimeLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Recessed Retro Display Preview + Sample Curve */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-6">
          {/* Mock Aperture Preview */}
          <div className="aperture-grid rounded-lg p-6 sm:p-7 flex flex-col justify-between min-h-[210px] border border-[#2c333b]">
            <div className="flex items-center justify-between text-xs font-mono text-aperture-muted tabular-nums">
              <span>Preview window</span>
              <span>01 / {String(config.wordCount).padStart(2, '0')}</span>
            </div>
            <div className="py-6 text-center">
              <span className="font-display font-bold text-4xl sm:text-5xl tracking-tight text-aperture-ink select-none">
                lantern
              </span>
            </div>
            <div className="space-y-2">
              <div className="h-1.5 w-full bg-[#2a3038] rounded-xs overflow-hidden">
                <div className="h-full w-3/5 bg-amber-meter origin-left" />
              </div>
              <div className="flex items-center justify-between text-xs font-mono text-aperture-muted tabular-nums">
                <span>One word every {config.intervalSeconds}s</span>
                <span>{config.intervalSeconds}.0s</span>
              </div>
            </div>
          </div>

          {/* Static Reference U-Curve Card */}
          <div className="bg-surface border border-line rounded-lg p-6 flex-1 flex flex-col justify-between retro-chassis-shadow">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-ink">What the results chart reveals</h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Most people recall early words (Primacy) and final words (Recency) better than the middle.
              </p>
            </div>

            <div className="mt-5">
              <svg
                viewBox="0 0 360 118"
                className="w-full h-auto block"
                role="img"
                aria-label="Diagram showing typical U-shaped serial position curve across First, Middle, and Last positions"
              >
                {/* Zone shading */}
                <rect x="24" y="14" width="104" height="76" fill="#eceef0" />
                <rect x="128" y="14" width="104" height="76" fill="#f9fafb" />
                <rect x="232" y="14" width="104" height="76" fill="#eceef0" />

                {/* Subtle grid lines */}
                <line x1="24" y1="33" x2="336" y2="33" stroke="#d5dae2" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="24" y1="62" x2="336" y2="62" stroke="#d5dae2" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="24" y1="90" x2="336" y2="90" stroke="#9fa8b5" strokeWidth="1" />

                {/* Zone headers */}
                <text x="76" y="10" textAnchor="middle" fill="#525864" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                  First
                </text>
                <text x="180" y="10" textAnchor="middle" fill="#525864" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                  Middle
                </text>
                <text x="284" y="10" textAnchor="middle" fill="#525864" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                  Last
                </text>

                {/* Typical U-curve */}
                <path
                  d="M 40 28 C 68 38, 92 66, 134 73 C 170 79, 204 78, 238 66 C 272 52, 294 31, 320 22"
                  fill="none"
                  stroke="#156e57"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Key anchor dots */}
                <circle cx="40" cy="28" r="3.5" fill="#156e57" />
                <circle cx="180" cy="77" r="3.5" fill="#525864" />
                <circle cx="320" cy="22" r="3.5" fill="#d94c1f" />

                {/* Bottom labels */}
                <text x="76" y="108" textAnchor="middle" fill="#171a1f" fontSize="10.5" fontFamily="DM Sans, sans-serif">
                  Primacy
                </text>
                <text x="180" y="108" textAnchor="middle" fill="#525864" fontSize="10.5" fontFamily="DM Sans, sans-serif">
                  Middle dip
                </text>
                <text x="284" y="108" textAnchor="middle" fill="#171a1f" fontSize="10.5" fontFamily="DM Sans, sans-serif">
                  Recency
                </text>
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Clean 3-step horizontal protocol strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-line divide-y md:divide-y-0 md:divide-x divide-line bg-surface/60">
        <div className="p-6 space-y-1.5">
          <p className="text-xs font-mono text-ink-muted tabular-nums">Step 01</p>
          <h3 className="text-base font-semibold text-ink">Watch the sequence</h3>
          <p className="text-sm text-ink-muted leading-relaxed">
            {config.wordCount} distinct words display one after another with a {config.intervalSeconds}-second gap between each word.
          </p>
        </div>
        <div className="p-6 space-y-1.5">
          <p className="text-xs font-mono text-ink-muted tabular-nums">Step 02</p>
          <h3 className="text-base font-semibold text-ink">Type what you recall</h3>
          <p className="text-sm text-ink-muted leading-relaxed">
            After the final chime, type every word you remember in any order — one at a time or pasted as a list.
          </p>
        </div>
        <div className="p-6 space-y-1.5">
          <p className="text-xs font-mono text-ink-muted tabular-nums">Step 03</p>
          <h3 className="text-base font-semibold text-ink">Read your recall chart</h3>
          <p className="text-sm text-ink-muted leading-relaxed">
            See exact hits and misses across First, Middle, and Last positions, and track your average curve over time.
          </p>
        </div>
      </section>

      {/* Recent run shortcut if history exists */}
      {latestSession && (
        <section className="bg-surface border border-line rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 retro-chassis-shadow">
          <div className="space-y-1">
            <p className="text-xs font-mono text-ink-muted">Last completed test</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink tabular-nums">
              <span className="font-semibold">
                {latestSession.recalledCount} / {latestSession.totalWords} recalled ({latestSession.accuracy}%)
              </span>
              <span aria-hidden="true" className="text-line-strong">·</span>
              <span className="text-ink-muted">{latestSession.pattern.title}</span>
              <span aria-hidden="true" className="text-line-strong">·</span>
              <span className="text-ink-muted font-mono text-xs">
                First {latestSession.zones.first.percentage}% / Mid {latestSession.zones.middle.percentage}% / Last {latestSession.zones.last.percentage}%
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onInspectSession(latestSession);
            }}
            className="retro-key-secondary px-4 py-2 text-sm font-medium text-ink bg-chassis border border-line-strong rounded-md hover:bg-chassis-deep whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            View Chart
          </button>
        </section>
      )}
    </div>
  );
};
