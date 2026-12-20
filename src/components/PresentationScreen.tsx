import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { soundFX } from '../utils/audio';

interface PresentationScreenProps {
  words: string[];
  intervalSeconds: number;
  soundEnabled: boolean;
  isCountdown: boolean;
  isPaused: boolean;
  onCountdownDone: () => void;
  onComplete: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleSound: () => void;
  onCancelToTitle: () => void;
}

export const PresentationScreen: React.FC<PresentationScreenProps> = ({
  words,
  intervalSeconds,
  soundEnabled,
  isCountdown,
  isPaused,
  onCountdownDone,
  onComplete,
  onTogglePause,
  onRestart,
  onToggleSound,
  onCancelToTitle,
}) => {
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [remainingMs, setRemainingMs] = useState<number>(intervalSeconds * 1000);

  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const elapsedRef = useRef<number>(0);
  const lastFrameRef = useRef<number | null>(null);
  const lastSecondTickPlayedRef = useRef<number>(-1);
  const wordIndexRef = useRef<number>(0);
  const intervalMs = intervalSeconds * 1000;

  // Reset indices when a fresh sequence starts or restarts
  useEffect(() => {
    setCountdownNum(3);
    setCurrentIndex(0);
    wordIndexRef.current = 0;
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    lastSecondTickPlayedRef.current = -1;
    setRemainingMs(intervalMs);
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(1)';
    }
  }, [words, intervalMs]);

  // Countdown phase: crisp 3 → 2 → 1 lead-in (780ms per step)
  useEffect(() => {
    if (!isCountdown || isPaused) return;

    setCountdownNum(3);
    soundFX.playCountdownPip(false);

    let step = 3;
    const timer = window.setInterval(() => {
      step -= 1;
      if (step >= 1) {
        setCountdownNum(step);
        soundFX.playCountdownPip(false);
      } else {
        window.clearInterval(timer);
        soundFX.playCountdownPip(true);
        onCountdownDone();
      }
    }, 780);

    return () => window.clearInterval(timer);
  }, [isCountdown, isPaused, words, onCountdownDone]);

  // Play word chime when active presentation begins or advances
  useEffect(() => {
    if (isCountdown || isPaused) return;
    if (elapsedRef.current < 80) {
      soundFX.playWordAdvance(currentIndex, words.length);
    }
  }, [currentIndex, isCountdown, isPaused, words.length]);

  // High-precision requestAnimationFrame loop driving the countdown bar & word advance
  useEffect(() => {
    if (isCountdown || isPaused) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = Math.min(now - lastFrameRef.current, 120);
      lastFrameRef.current = now;
      elapsedRef.current += delta;

      const rem = Math.max(0, intervalMs - elapsedRef.current);
      const ratio = Math.max(0, Math.min(1, rem / intervalMs));

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }

      // Soft tick when 1 second remains on the current word (if not final transition)
      if (
        rem <= 1050 &&
        rem > 100 &&
        intervalSeconds >= 3 &&
        lastSecondTickPlayedRef.current !== wordIndexRef.current
      ) {
        lastSecondTickPlayedRef.current = wordIndexRef.current;
        soundFX.playLastSecondTick();
      }

      // Update displayed decimal timer smoothly (rounded to 0.1s)
      setRemainingMs((prev) => {
        if (Math.ceil(prev / 100) !== Math.ceil(rem / 100)) {
          return rem;
        }
        return prev;
      });

      if (elapsedRef.current >= intervalMs) {
        const nextIdx = wordIndexRef.current + 1;
        if (nextIdx >= words.length) {
          soundFX.playSequenceComplete();
          onComplete();
          return;
        }
        wordIndexRef.current = nextIdx;
        elapsedRef.current = 0;
        lastSecondTickPlayedRef.current = -1;
        setCurrentIndex(nextIdx);
        setRemainingMs(intervalMs);
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = 'scaleX(1)';
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isCountdown, isPaused, intervalMs, intervalSeconds, words.length, onComplete]);

  // Spacebar toggles pause during active presentation
  useEffect(() => {
    if (isCountdown) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        soundFX.playButtonClick();
        onTogglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCountdown, onTogglePause]);

  const currentWord = words[currentIndex] ?? '';
  const remainingSecFormatted = (Math.ceil(remainingMs / 100) / 10).toFixed(1);

  return (
    <div className="animate-panel-in max-w-4xl mx-auto space-y-6">
      {/* Subtle top control metadata strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
        <div className="flex items-center gap-3 font-mono tabular-nums text-ink-muted">
          <span className="text-ink font-medium">
            {isCountdown
              ? 'Get ready'
              : `Word ${String(currentIndex + 1).padStart(2, '0')} of ${String(words.length).padStart(2, '0')}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>{intervalSeconds}s gap</span>
          {isPaused && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-signal font-medium">Paused</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-recalled shrink-0" />
          ) : (
            <VolumeX className="w-4 h-4 shrink-0" />
          )}
          <span>{soundEnabled ? 'Sound on' : 'Muted'}</span>
        </button>
      </div>

      {/* Recessed Retro Tachistoscope Display */}
      <div className="aperture-grid rounded-xl border border-[#2c333b] p-6 sm:p-10 md:p-12 flex flex-col justify-between min-h-[340px] sm:min-h-[400px]">
        {/* Top instrument row */}
        <div className="flex items-center justify-between text-xs font-mono text-aperture-muted tabular-nums">
          <span>
            {isCountdown
              ? 'Starting sequence'
              : isPaused
                ? 'Display held'
                : 'Memorize this word'}
          </span>
          <span>{isCountdown ? `${countdownNum}` : `${remainingSecFormatted}s left`}</span>
        </div>

        {/* Focal Word Aperture */}
        <div className="flex-1 flex items-center justify-center py-8" aria-live="polite" aria-atomic="true">
          {isCountdown ? (
            <div key={`cd-${countdownNum}`} className="animate-word-reveal text-center space-y-3">
              <span className="block font-mono font-semibold text-7xl sm:text-8xl text-amber-meter tabular-nums leading-none">
                {countdownNum}
              </span>
              <span className="block text-sm font-sans text-aperture-muted">
                First word appears in a moment
              </span>
            </div>
          ) : (
            <div key={`w-${currentIndex}`} className="animate-word-reveal text-center">
              <span
                className={`block font-display font-bold tracking-tight leading-none select-none transition-opacity duration-150 ${
                  isPaused ? 'text-aperture-muted opacity-50' : 'text-aperture-ink opacity-100'
                } text-[clamp(3rem,9vw,5.75rem)]`}
              >
                {isPaused ? 'paused' : currentWord}
              </span>
            </div>
          )}
        </div>

        {/* Bottom meter & position readout */}
        <div className="space-y-4">
          <div className="h-2 w-full bg-[#2a3038] rounded-xs overflow-hidden">
            <div
              ref={progressBarRef}
              className={`h-full w-full origin-left ${
                isCountdown ? 'bg-aperture-muted/40' : isPaused ? 'bg-aperture-muted' : 'bg-amber-meter'
              }`}
              style={{ transform: isCountdown ? 'scaleX(1)' : undefined }}
            />
          </div>

          {/* Segmented Mechanical Position Track */}
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${words.length}, minmax(0, 1fr))` }}
            aria-label={`Progress: word ${currentIndex + 1} of ${words.length}`}
          >
            {words.map((_, idx) => {
              const isPast = !isCountdown && idx < currentIndex;
              const isActive = !isCountdown && idx === currentIndex;
              return (
                <div
                  key={idx}
                  className={`h-2 rounded-[2px] transition-colors duration-150 ${
                    isActive
                      ? 'bg-amber-meter'
                      : isPast
                        ? 'bg-recalled'
                        : 'bg-[#2c333b]'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Controls row below the aperture */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex flex-wrap items-center gap-3">
          {!isCountdown && (
            <button
              type="button"
              onClick={() => {
                soundFX.playButtonClick();
                onTogglePause();
              }}
              className="retro-key-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-surface text-ink border border-line-strong rounded-md hover:bg-chassis-deep whitespace-nowrap"
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 shrink-0" />
                  <span>Pause</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onRestart();
            }}
            className="retro-key-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-surface text-ink border border-line rounded-md hover:bg-chassis-deep whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onCancelToTitle();
            }}
            className="px-3 py-2.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
          >
            Back to Setup
          </button>
        </div>

        {!isCountdown && (
          <button
            type="button"
            onClick={() => {
              soundFX.playSequenceComplete();
              onComplete();
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-signal transition-colors whitespace-nowrap"
          >
            <SkipForward className="w-4 h-4 shrink-0" />
            <span>Skip to Recall</span>
          </button>
        )}
      </div>

      {!isCountdown && (
        <p className="text-xs text-ink-muted text-center font-mono">
          Tip: Press Space to pause or resume. Recall begins automatically after word {words.length}.
        </p>
      )}
    </div>
  );
};
