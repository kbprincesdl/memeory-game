export type GamePhase = 'TITLE' | 'COUNTDOWN' | 'PRESENTING' | 'RECALL' | 'RESULTS';

export type ActiveTab = 'test' | 'history' | 'science';

export type ZoneId = 'first' | 'middle' | 'last';

export interface TestConfig {
  wordCount: 10 | 15 | 20;
  intervalSeconds: 3 | 5 | 7;
  soundEnabled: boolean;
  allowCloseSpelling: boolean;
}

export interface WordResult {
  word: string;
  position: number; // 1-indexed
  zone: ZoneId;
  recalled: boolean;
  matchType: 'exact' | 'close' | 'missed';
  typedAs: string | null;
  recallOrder: number | null; // 1-indexed order in which the user typed/added it
}

export interface ZoneStats {
  id: ZoneId;
  label: string;
  rangeLabel: string;
  recalled: number;
  total: number;
  percentage: number;
}

export interface MemoryPattern {
  title: string;
  summary: string;
  strongest: 'primacy' | 'middle' | 'recency' | 'u-curve' | 'balanced' | 'none';
}

export interface SessionRecord {
  id: string;
  timestamp: number;
  config: TestConfig;
  words: WordResult[];
  recalledCount: number;
  totalWords: number;
  accuracy: number; // 0..100 integer
  zones: {
    first: ZoneStats;
    middle: ZoneStats;
    last: ZoneStats;
  };
  pattern: MemoryPattern;
  intrusions: string[];
  recallDurationSec: number;
}
