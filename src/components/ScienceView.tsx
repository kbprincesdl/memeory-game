import React from 'react';
import { Play } from 'lucide-react';

interface ScienceViewProps {
  onStartTest: () => void;
}

export const ScienceView: React.FC<ScienceViewProps> = ({ onStartTest }) => {
  return (
    <div className="animate-panel-in max-w-4xl mx-auto space-y-8">
      <section className="bg-surface border border-line rounded-lg p-6 sm:p-9 retro-chassis-shadow space-y-4">
        <p className="text-xs font-mono text-ink-muted">Cognitive psychology reference</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          The Serial Position Effect
        </h1>
        <p className="text-base text-ink-muted leading-relaxed max-w-[68ch]">
          When people try to remember an ordered list of words right after seeing it, recall rarely
          drops off evenly. Instead, performance tends to form a U-shaped curve: words near the
          beginning and the end are remembered far more reliably than words in the middle.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-line divide-y md:divide-y-0 md:divide-x divide-line bg-surface rounded-lg border retro-chassis-shadow">
        <div className="p-6 space-y-2">
          <p className="text-xs font-mono text-recalled">Positions 1–5</p>
          <h2 className="text-lg font-semibold text-ink">Primacy effect</h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            Early words arrive when attention is fresh and there are few competing items to juggle.
            You have time to rehearse them mentally, moving them closer to long-term storage.
          </p>
        </div>

        <div className="p-6 space-y-2">
          <p className="text-xs font-mono text-ink-muted">Positions 6–10</p>
          <h2 className="text-lg font-semibold text-ink">The middle dip</h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            Middle words arrive after your mental rehearsal buffer is already crowded, and before
            the end of the list. Without linking them into a story, they are the easiest to forget.
          </p>
        </div>

        <div className="p-6 space-y-2">
          <p className="text-xs font-mono text-signal">Positions 11–15</p>
          <h2 className="text-lg font-semibold text-ink">Recency effect</h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            The final few words were seen just moments before recall starts. They often remain
            active inside short-term working memory, especially if you type them first.
          </p>
        </div>
      </section>

      <section className="bg-surface border border-line rounded-lg p-6 sm:p-8 retro-chassis-shadow space-y-5">
        <h2 className="text-xl font-semibold text-ink">Ways to lift your middle recall</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm text-ink-muted leading-relaxed">
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-ink">Visual chaining</h3>
            <p>
              With a 5-second gap per word, picture each new word interacting vividly with the one
              before it — unusual, oversized mental images stick far better than silently repeating text.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-ink">Chunk in threes</h3>
            <p>
              Mentally group the 15 words into five mini-scenes of three words each. Grouping reduces
              the feeling of one long undifferentiated stream.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs font-mono text-ink-muted">
            First documented by Hermann Ebbinghaus (1885) and popularized in free-recall curves by Bennet Murdock (1962).
          </p>
          <button
            type="button"
            onClick={onStartTest}
            className="retro-key-primary inline-flex items-center gap-2 bg-signal text-white font-display font-semibold text-sm px-5 py-2.5 rounded-md whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>Try a 15-Word Test</span>
          </button>
        </div>
      </section>
    </div>
  );
};
