import {
  MemoryPattern,
  SessionRecord,
  TestConfig,
  WordResult,
  ZoneId,
  ZoneStats,
} from '../types';

export const STORAGE_KEY = 'serial_recall_sessions_v1';
export const CONFIG_STORAGE_KEY = 'serial_recall_config_v1';

/**
 * Splits a sequence of N words cleanly into First (Primacy), Middle, and Last (Recency) zones.
 * For 15 words: First = 1..5, Middle = 6..10, Last = 11..15.
 * For 10 words: First = 1..3, Middle = 4..7, Last = 8..10.
 * For 20 words: First = 1..7, Middle = 8..13, Last = 14..20.
 */
export function getZoneBounds(total: number): {
  first: [number, number];
  middle: [number, number];
  last: [number, number];
} {
  if (total === 15) {
    return { first: [1, 5], middle: [6, 10], last: [11, 15] };
  }
  const edge = Math.floor(total / 3);
  if (total === 10) {
    return { first: [1, 3], middle: [4, 7], last: [8, 10] };
  }
  const firstEnd = edge + (total % 3 > 0 ? 1 : 0);
  const lastStart = total - firstEnd + 1;
  return {
    first: [1, firstEnd],
    middle: [firstEnd + 1, lastStart - 1],
    last: [lastStart, total],
  };
}

export function getZoneForPosition(position: number, total: number): ZoneId {
  const bounds = getZoneBounds(total);
  if (position <= bounds.first[1]) return 'first';
  if (position <= bounds.middle[1]) return 'middle';
  return 'last';
}

/** Standard Levenshtein edit distance for gentle typo detection */
function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

/** Parses pasted or free-typed text into clean unique lowercase words preserving entry order */
export function parseWordInput(raw: string): string[] {
  const tokens = raw
    .split(/[\s,;.\n\r\t]+/)
    .map((t) => t.toLowerCase().replace(/[^a-z'-]/g, '').trim())
    .filter((t) => t.length > 0);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const token of tokens) {
    if (!seen.has(token)) {
      seen.add(token);
      unique.push(token);
    }
  }
  return unique;
}

function buildPatternInsight(first: ZoneStats, middle: ZoneStats, last: ZoneStats, totalRecalled: number): MemoryPattern {
  if (totalRecalled === 0) {
    return {
      title: 'No words matched',
      summary: 'Try picturing each word as a vivid object or linking consecutive words into a quick story.',
      strongest: 'none',
    };
  }

  const maxPct = Math.max(first.percentage, middle.percentage, last.percentage);
  const minPct = Math.min(first.percentage, middle.percentage, last.percentage);
  const spread = maxPct - minPct;

  if (spread <= 15) {
    return {
      title: 'Evenly distributed recall',
      summary: `Your recall stayed steady across First (${first.percentage}%), Middle (${middle.percentage}%), and Last (${last.percentage}%).`,
      strongest: 'balanced',
    };
  }

  // Classic U-curve: both start and end substantially higher than the middle
  if (
    first.percentage - middle.percentage >= 15 &&
    last.percentage - middle.percentage >= 15 &&
    Math.abs(first.percentage - last.percentage) <= 20
  ) {
    return {
      title: 'Classic U-shaped recall curve',
      summary: `Both early words (${first.percentage}%) and final words (${last.percentage}%) outperformed the middle (${middle.percentage}%) — matching the classic serial position effect.`,
      strongest: 'u-curve',
    };
  }

  if (first.percentage >= last.percentage && first.percentage >= middle.percentage) {
    return {
      title: 'Strongest at the start (Primacy)',
      summary: `You remembered ${first.recalled} of ${first.total} early words (${first.percentage}%), showing strong transfer into longer-term memory.`,
      strongest: 'primacy',
    };
  }

  if (last.percentage >= first.percentage && last.percentage >= middle.percentage) {
    return {
      title: 'Strongest at the end (Recency)',
      summary: `You remembered ${last.recalled} of ${last.total} final words (${last.percentage}%), holding the latest items clearly in working memory.`,
      strongest: 'recency',
    };
  }

  return {
    title: 'Strongest in the middle',
    summary: `Unusually strong middle recall (${middle.percentage}%) compared to the start (${first.percentage}%) and end (${last.percentage}%).`,
    strongest: 'middle',
  };
}

export function evaluateSession(
  presentedWords: string[],
  recalledEntries: string[],
  config: TestConfig,
  recallDurationSec: number
): SessionRecord {
  const total = presentedWords.length;
  const bounds = getZoneBounds(total);
  const usedEntries = new Set<number>();

  // Pass 1: exact matches first so they never get shadowed by close matches
  const results: WordResult[] = presentedWords.map((word, idx) => {
    const position = idx + 1;
    const zone = getZoneForPosition(position, total);
    const exactIndex = recalledEntries.findIndex(
      (entry, eIdx) => !usedEntries.has(eIdx) && entry.toLowerCase() === word.toLowerCase()
    );
    if (exactIndex !== -1) {
      usedEntries.add(exactIndex);
      return {
        word,
        position,
        zone,
        recalled: true,
        matchType: 'exact',
        typedAs: recalledEntries[exactIndex],
        recallOrder: exactIndex + 1,
      };
    }
    return {
      word,
      position,
      zone,
      recalled: false,
      matchType: 'missed',
      typedAs: null,
      recallOrder: null,
    };
  });

  // Pass 2: optional 1-letter typo tolerance for words >= 5 characters
  if (config.allowCloseSpelling) {
    for (const res of results) {
      if (res.recalled) continue;
      if (res.word.length < 5) continue;
      const closeIndex = recalledEntries.findIndex(
        (entry, eIdx) =>
          !usedEntries.has(eIdx) &&
          entry.length >= 4 &&
          editDistance(entry.toLowerCase(), res.word.toLowerCase()) === 1
      );
      if (closeIndex !== -1) {
        usedEntries.add(closeIndex);
        res.recalled = true;
        res.matchType = 'close';
        res.typedAs = recalledEntries[closeIndex];
        res.recallOrder = closeIndex + 1;
      }
    }
  }

  const intrusions = recalledEntries.filter((_, eIdx) => !usedEntries.has(eIdx));

  const calcZone = (id: ZoneId, label: string, range: [number, number]): ZoneStats => {
    const slice = results.filter((r) => r.zone === id);
    const recalled = slice.filter((r) => r.recalled).length;
    return {
      id,
      label,
      rangeLabel: `${range[0]}–${range[1]}`,
      recalled,
      total: slice.length,
      percentage: slice.length > 0 ? Math.round((recalled / slice.length) * 100) : 0,
    };
  };

  const first = calcZone('first', 'First', bounds.first);
  const middle = calcZone('middle', 'Middle', bounds.middle);
  const last = calcZone('last', 'Last', bounds.last);
  const recalledCount = results.filter((r) => r.recalled).length;
  const accuracy = total > 0 ? Math.round((recalledCount / total) * 100) : 0;

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    config: { ...config },
    words: results,
    recalledCount,
    totalWords: total,
    accuracy,
    zones: { first, middle, last },
    pattern: buildPatternInsight(first, middle, last, recalledCount),
    intrusions,
    recallDurationSec,
  };
}

export function loadSessions(): SessionRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: SessionRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedConfig(): TestConfig {
  const defaults: TestConfig = {
    wordCount: 15,
    intervalSeconds: 5,
    soundEnabled: true,
    allowCloseSpelling: true,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<TestConfig>;
    return {
      wordCount: parsed.wordCount === 10 || parsed.wordCount === 15 || parsed.wordCount === 20 ? parsed.wordCount : 15,
      intervalSeconds:
        parsed.intervalSeconds === 3 || parsed.intervalSeconds === 5 || parsed.intervalSeconds === 7
          ? parsed.intervalSeconds
          : 5,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      allowCloseSpelling:
        typeof parsed.allowCloseSpelling === 'boolean' ? parsed.allowCloseSpelling : true,
    };
  } catch {
    return defaults;
  }
}

export function saveConfig(config: TestConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore
  }
}

export function formatShortDate(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}
