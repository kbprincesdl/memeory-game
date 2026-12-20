import React, { useEffect, useRef, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { soundFX } from '../utils/audio';
import { parseWordInput } from '../utils/scoring';

interface RecallScreenProps {
  totalWords: number;
  allowCloseSpelling: boolean;
  onSubmit: (entries: string[], recallDurationSec: number) => void;
  onRestart: () => void;
}

type EntryMode = 'single' | 'paste';

export const RecallScreen: React.FC<RecallScreenProps> = ({
  totalWords,
  allowCloseSpelling,
  onSubmit,
  onRestart,
}) => {
  const [mode, setMode] = useState<EntryMode>('single');
  const [draft, setDraft] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [enteredWords, setEnteredWords] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const startTimeRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    startTimeRef.current = Date.now();
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (mode === 'single') {
      inputRef.current?.focus();
    } else {
      textareaRef.current?.focus();
    }
  }, [mode]);

  const addRawText = (raw: string) => {
    const parsed = parseWordInput(raw);
    if (parsed.length === 0) return;

    const existing = new Set(enteredWords.map((w) => w.toLowerCase()));
    const fresh: string[] = [];
    let skippedDupes = 0;

    for (const w of parsed) {
      if (existing.has(w)) {
        skippedDupes += 1;
      } else {
        existing.add(w);
        fresh.push(w);
      }
    }

    if (fresh.length > 0) {
      setEnteredWords((prev) => [...prev, ...fresh]);
      soundFX.playKeyAdd();
      setNotice(
        skippedDupes > 0
          ? `Added ${fresh.length}. Skipped duplicate word${skippedDupes > 1 ? 's' : ''}.`
          : null
      );
    } else if (skippedDupes > 0) {
      setNotice(`"${parsed[0]}" is already in your list.`);
    }
    setDraft('');
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      if (draft.trim().length > 0) {
        e.preventDefault();
        addRawText(draft);
      } else if (e.key === 'Enter' && enteredWords.length > 0 && e.metaKey) {
        e.preventDefault();
        handleCheckResults();
      }
    } else if (e.key === 'Backspace' && draft.length === 0 && enteredWords.length > 0) {
      const removed = enteredWords[enteredWords.length - 1];
      setEnteredWords((prev) => prev.slice(0, -1));
      setDraft(removed);
      soundFX.playKeyRemove();
    }
  };

  const handleRemoveWord = (word: string) => {
    setEnteredWords((prev) => prev.filter((w) => w !== word));
    soundFX.playKeyRemove();
  };

  const handleModeSwitch = (next: EntryMode) => {
    if (next === mode) return;
    soundFX.playButtonClick();
    if (next === 'paste') {
      const combined = [...enteredWords, ...parseWordInput(draft)];
      setPasteText(combined.join(', '));
      setDraft('');
    } else {
      setEnteredWords(parseWordInput(pasteText));
    }
    setNotice(null);
    setMode(next);
  };

  const getFinalEntries = (): string[] => {
    if (mode === 'paste') {
      return parseWordInput(pasteText);
    }
    const existing = new Set(enteredWords.map((w) => w.toLowerCase()));
    const extra = parseWordInput(draft).filter((w) => !existing.has(w));
    return [...enteredWords, ...extra];
  };

  const handleCheckResults = () => {
    const finalEntries = getFinalEntries();
    if (finalEntries.length === 0) {
      setNotice('Type at least one word before checking results.');
      return;
    }
    const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    onSubmit(finalEntries, durationSec);
  };

  const currentCount = getFinalEntries().length;
  const elapsedLabel = `${Math.floor(elapsedSec / 60)}:${String(elapsedSec % 60).padStart(2, '0')}`;

  return (
    <div className="animate-panel-in max-w-3xl mx-auto space-y-6">
      <div className="bg-surface border border-line rounded-lg p-6 sm:p-8 retro-chassis-shadow space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-mono text-ink-muted tabular-nums">
              Sequence complete · {totalWords} words shown · Recall time {elapsedLabel}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Type every word you remember
            </h1>
            <p className="text-sm text-ink-muted">
              Order does not matter — we will map each match back to its original position.
              {allowCloseSpelling ? ' Minor 1-letter typos on longer words are accepted.' : ''}
            </p>
          </div>

          {/* Entry mode switch */}
          <div
            className="inline-flex items-center p-1 bg-chassis border border-line rounded-md shrink-0 self-start"
            role="group"
            aria-label="Word entry mode"
          >
            <button
              type="button"
              onClick={() => handleModeSwitch('single')}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm whitespace-nowrap transition-colors ${
                mode === 'single'
                  ? 'bg-surface text-ink border border-line-strong shadow-xs'
                  : 'text-ink-muted hover:text-ink border border-transparent'
              }`}
            >
              One by one
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('paste')}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm whitespace-nowrap transition-colors ${
                mode === 'paste'
                  ? 'bg-surface text-ink border border-line-strong shadow-xs'
                  : 'text-ink-muted hover:text-ink border border-transparent'
              }`}
            >
              Paste list
            </button>
          </div>
        </div>

        {/* Input surface */}
        {mode === 'single' ? (
          <div className="space-y-4">
            <div className="flex items-stretch gap-2.5">
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (notice) setNotice(null);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Type a word and press Enter or Space"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="flex-1 min-w-0 px-4 py-3 text-base font-sans bg-white border border-line-strong rounded-md text-ink placeholder:text-ink-muted/70"
                aria-label="Type a remembered word"
              />
              <button
                type="button"
                onClick={() => addRawText(draft)}
                disabled={draft.trim().length === 0}
                className="retro-key-secondary inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium bg-chassis text-ink border border-line-strong rounded-md hover:bg-chassis-deep disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Add</span>
              </button>
            </div>

            {notice && <p className="text-xs font-medium text-signal">{notice}</p>}

            {/* Entered index slips */}
            <div className="min-h-[120px] p-4 bg-chassis border border-line rounded-md">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono text-ink-muted tabular-nums">
                  Entered words: {enteredWords.length} / {totalWords} target
                </span>
                {enteredWords.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEnteredWords([]);
                      soundFX.playKeyRemove();
                    }}
                    className="text-xs font-medium text-ink-muted hover:text-signal transition-colors"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {enteredWords.length === 0 ? (
                <p className="text-sm text-ink-muted py-4">
                  Your remembered words will stack here as you add them.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {enteredWords.map((word, idx) => (
                    <span
                      key={word}
                      className="inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 bg-surface border border-line-strong rounded-sm text-sm text-ink"
                    >
                      <span className="text-[11px] font-mono text-ink-muted tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-medium">{word}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveWord(word)}
                        aria-label={`Remove ${word}`}
                        className="p-0.5 text-ink-muted hover:text-signal rounded-xs transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <textarea
              ref={textareaRef}
              value={pasteText}
              onChange={(e) => {
                setPasteText(e.target.value);
                if (notice) setNotice(null);
              }}
              rows={6}
              placeholder="Type or paste words separated by spaces, commas, or new lines..."
              spellCheck={false}
              className="w-full p-4 text-base font-sans bg-white border border-line-strong rounded-md text-ink placeholder:text-ink-muted/70 resize-y"
              aria-label="List of remembered words"
            />
            <div className="flex items-center justify-between text-xs font-mono text-ink-muted tabular-nums">
              <span>{currentCount} unique word{currentCount === 1 ? '' : 's'} detected</span>
              {notice && <span className="text-signal font-sans font-medium">{notice}</span>}
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-line">
          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onRestart();
            }}
            className="text-sm font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
          >
            Discard and restart
          </button>

          <button
            type="button"
            onClick={handleCheckResults}
            disabled={currentCount === 0}
            className="retro-key-primary inline-flex items-center gap-2 px-6 py-3 text-sm sm:text-base font-display font-semibold bg-signal text-white rounded-md disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>Check Results</span>
          </button>
        </div>
      </div>
    </div>
  );
};
