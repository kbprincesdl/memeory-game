import React, { useMemo, useState } from 'react';
import { SessionRecord, WordResult } from '../types';
import { getZoneBounds } from '../utils/scoring';
import { soundFX } from '../utils/audio';

type ChartMode = 'positions' | 'zones' | 'curve';

interface SerialPositionChartProps {
  session: SessionRecord;
  allSessions: SessionRecord[];
}

export const SerialPositionChart: React.FC<SerialPositionChartProps> = ({
  session,
  allSessions,
}) => {
  const [mode, setMode] = useState<ChartMode>('positions');
  const [selectedPos, setSelectedPos] = useState<number | null>(null);

  const total = session.totalWords;
  const bounds = getZoneBounds(total);

  const matchingSessions = useMemo(
    () => allSessions.filter((s) => s.totalWords === total),
    [allSessions, total]
  );

  const activeWord: WordResult | null = useMemo(() => {
    if (selectedPos === null) return null;
    return session.words.find((w) => w.position === selectedPos) ?? null;
  }, [selectedPos, session.words]);

  // Average recall percentage per serial position across matching historical sessions
  const averageByPos = useMemo(() => {
    if (matchingSessions.length === 0) return [];
    const arr: Array<{ position: number; pct: number; hits: number; count: number }> = [];
    for (let pos = 1; pos <= total; pos++) {
      let hits = 0;
      let count = 0;
      for (const s of matchingSessions) {
        const w = s.words.find((item) => item.position === pos);
        if (w) {
          count += 1;
          if (w.recalled) hits += 1;
        }
      }
      arr.push({
        position: pos,
        pct: count > 0 ? Math.round((hits / count) * 100) : 0,
        hits,
        count,
      });
    }
    return arr;
  }, [matchingSessions, total]);

  // Chart layout constants (SVG user coordinates)
  const svgW = 760;
  const svgH = 268;
  const padL = 48;
  const padR = 24;
  const padT = 36;
  const padB = 46;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const slotW = plotW / total;

  const zoneRect = (range: [number, number]) => {
    const x = padL + (range[0] - 1) * slotW;
    const width = (range[1] - range[0] + 1) * slotW;
    return { x, width, center: x + width / 2 };
  };

  const firstRect = zoneRect(bounds.first);
  const middleRect = zoneRect(bounds.middle);
  const lastRect = zoneRect(bounds.last);

  // Trendline points through the 3 zone averages overlaid on the position chart
  const zoneTrendPoints = [
    {
      x: firstRect.center,
      y: padT + plotH * (1 - session.zones.first.percentage / 100),
      pct: session.zones.first.percentage,
    },
    {
      x: middleRect.center,
      y: padT + plotH * (1 - session.zones.middle.percentage / 100),
      pct: session.zones.middle.percentage,
    },
    {
      x: lastRect.center,
      y: padT + plotH * (1 - session.zones.last.percentage / 100),
      pct: session.zones.last.percentage,
    },
  ];

  const zoneMaxPct = Math.max(
    session.zones.first.percentage,
    session.zones.middle.percentage,
    session.zones.last.percentage
  );

  const handleModeChange = (next: ChartMode) => {
    soundFX.playButtonClick();
    setMode(next);
  };

  return (
    <div className="bg-surface border border-line rounded-lg p-5 sm:p-7 retro-chassis-shadow space-y-5">
      {/* Header + view switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-semibold text-ink">
            Serial Position Recall Chart
          </h2>
          <p className="text-xs font-mono text-ink-muted tabular-nums">
            {mode === 'positions' &&
              `Positions 1–${total} · Solid bars recalled · Hollow outlines missed · Hover or click any bar`}
            {mode === 'zones' &&
              `Grouped comparison: First (${bounds.first[0]}–${bounds.first[1]}), Middle (${bounds.middle[0]}–${bounds.middle[1]}), Last (${bounds.last[0]}–${bounds.last[1]})`}
            {mode === 'curve' &&
              `Average recall probability per position across ${matchingSessions.length} saved ${total}-word test${matchingSessions.length === 1 ? '' : 's'}`}
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 bg-chassis border border-line rounded-md self-start shrink-0"
          role="tablist"
          aria-label="Chart view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'positions'}
            onClick={() => handleModeChange('positions')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm whitespace-nowrap transition-colors ${
              mode === 'positions'
                ? 'bg-surface text-ink border border-line-strong shadow-xs'
                : 'text-ink-muted hover:text-ink border border-transparent'
            }`}
          >
            By Position
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'zones'}
            onClick={() => handleModeChange('zones')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm whitespace-nowrap transition-colors ${
              mode === 'zones'
                ? 'bg-surface text-ink border border-line-strong shadow-xs'
                : 'text-ink-muted hover:text-ink border border-transparent'
            }`}
          >
            Zone Totals
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'curve'}
            onClick={() => handleModeChange('curve')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm whitespace-nowrap transition-colors ${
              mode === 'curve'
                ? 'bg-surface text-ink border border-line-strong shadow-xs'
                : 'text-ink-muted hover:text-ink border border-transparent'
            }`}
          >
            Average Curve
          </button>
        </div>
      </div>

      {/* Mode 1: Exact position bars 1..N + zone curve overlay */}
      {mode === 'positions' && (
        <div className="space-y-4">
          <div className="overflow-x-auto -mx-2 px-2">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[560px] h-auto block"
              role="img"
              aria-label={`Bar chart showing which of the ${total} words were recalled by serial position`}
            >
              {/* Zone background bands */}
              <rect x={firstRect.x} y={padT} width={firstRect.width} height={plotH} fill="#edf0f3" />
              <rect x={middleRect.x} y={padT} width={middleRect.width} height={plotH} fill="#f9fafb" />
              <rect x={lastRect.x} y={padT} width={lastRect.width} height={plotH} fill="#edf0f3" />

              {/* Zone boundary rules */}
              <line
                x1={middleRect.x}
                y1={padT}
                x2={middleRect.x}
                y2={padT + plotH}
                stroke="#cbd2dc"
                strokeWidth="1"
              />
              <line
                x1={lastRect.x}
                y1={padT}
                x2={lastRect.x}
                y2={padT + plotH}
                stroke="#cbd2dc"
                strokeWidth="1"
              />

              {/* Zone headers above plot */}
              <text
                x={firstRect.center}
                y={18}
                textAnchor="middle"
                fill="#171a1f"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                First ({session.zones.first.percentage}%)
              </text>
              <text
                x={middleRect.center}
                y={18}
                textAnchor="middle"
                fill="#171a1f"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                Middle ({session.zones.middle.percentage}%)
              </text>
              <text
                x={lastRect.center}
                y={18}
                textAnchor="middle"
                fill="#171a1f"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                Last ({session.zones.last.percentage}%)
              </text>

              {/* Horizontal gridlines */}
              {[0, 50, 100].map((pct) => {
                const y = padT + plotH * (1 - pct / 100);
                return (
                  <g key={pct}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke={pct === 0 ? '#7c8594' : '#d5dae2'}
                      strokeWidth={pct === 0 ? 1.2 : 1}
                      strokeDasharray={pct === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#525864"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {pct === 100 ? 'Hit' : pct === 0 ? 'Miss' : '50%'}
                    </text>
                  </g>
                );
              })}

              {/* Bars for each word position */}
              {session.words.map((item, idx) => {
                const barPad = Math.max(4, slotW * 0.22);
                const barW = slotW - barPad * 2;
                const x = padL + idx * slotW + barPad;
                const barCenter = x + barW / 2;
                const isSelected = selectedPos === item.position;
                const hitH = plotH * 0.84;
                const missH = 26;
                const barY = item.recalled ? padT + plotH - hitH : padT + plotH - missH;
                const barH = item.recalled ? hitH : missH;

                return (
                  <g
                    key={item.position}
                    className="cursor-pointer"
                    onMouseEnter={() => setSelectedPos(item.position)}
                    onClick={() => {
                      soundFX.playButtonClick();
                      setSelectedPos(isSelected ? null : item.position);
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Position ${item.position}, word ${item.word}, ${item.recalled ? 'recalled' : 'missed'}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedPos(isSelected ? null : item.position);
                      }
                    }}
                  >
                    {/* Invisible full-height hover column */}
                    <rect
                      x={padL + idx * slotW}
                      y={padT}
                      width={slotW}
                      height={plotH + 34}
                      fill={isSelected ? 'rgba(217, 76, 31, 0.08)' : 'transparent'}
                    />

                    {/* Bar geometry */}
                    {item.recalled ? (
                      <>
                        <rect
                          x={x}
                          y={barY}
                          width={barW}
                          height={barH}
                          rx={2}
                          fill={item.matchType === 'close' ? '#23866c' : '#156e57'}
                          stroke={isSelected ? '#d94c1f' : '#0d4c3b'}
                          strokeWidth={isSelected ? 2 : 0.75}
                        />
                        <text
                          x={barCenter}
                          y={barY - 6}
                          textAnchor="middle"
                          fill="#156e57"
                          fontSize="11"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          ✓
                        </text>
                      </>
                    ) : (
                      <>
                        <rect
                          x={x}
                          y={barY}
                          width={barW}
                          height={barH}
                          rx={2}
                          fill="#f4f5f7"
                          stroke={isSelected ? '#d94c1f' : '#949eab'}
                          strokeWidth={isSelected ? 2 : 1.2}
                          strokeDasharray="3 2"
                        />
                        <text
                          x={barCenter}
                          y={barY - 5}
                          textAnchor="middle"
                          fill="#6b7380"
                          fontSize="10"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          ×
                        </text>
                      </>
                    )}

                    {/* Position number on X-axis */}
                    <text
                      x={barCenter}
                      y={padT + plotH + 17}
                      textAnchor="middle"
                      fill={isSelected ? '#d94c1f' : '#171a1f'}
                      fontSize="10.5"
                      fontWeight={isSelected ? '700' : '500'}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {String(item.position).padStart(2, '0')}
                    </text>

                    {/* Tiny zone cue dot label under number for recall order */}
                    {item.recallOrder !== null && (
                      <text
                        x={barCenter}
                        y={padT + plotH + 31}
                        textAnchor="middle"
                        fill="#525864"
                        fontSize="8.5"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        #{item.recallOrder}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Zone average trendline overlay */}
              <polyline
                points={zoneTrendPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#d94c1f"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
              {zoneTrendPoints.map((p, i) => (
                <g key={i} pointerEvents="none">
                  <circle cx={p.x} cy={p.y} r="5.5" fill="#f9fafb" stroke="#d94c1f" strokeWidth="2.5" />
                </g>
              ))}
            </svg>
          </div>

          {/* Interactive inspector line + legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-line text-sm">
            {activeWord ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  Position {String(activeWord.position).padStart(2, '0')} ·{' '}
                  {activeWord.zone.charAt(0).toUpperCase() + activeWord.zone.slice(1)}
                </span>
                <span className="font-display font-bold text-base text-ink">
                  {activeWord.word}
                </span>
                <span
                  className={`text-xs font-mono font-medium ${
                    activeWord.recalled ? 'text-recalled' : 'text-ink-muted'
                  }`}
                >
                  {activeWord.recalled
                    ? activeWord.matchType === 'close'
                      ? `✓ Close match (typed "${activeWord.typedAs}")`
                      : `✓ Recalled (entered #${activeWord.recallOrder})`
                    : '× Missed'}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-muted font-mono">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 rounded-[2px] bg-recalled" aria-hidden="true" />
                  Recalled (✓)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block w-3 h-3 rounded-[2px] bg-[#f4f5f7] border border-dashed border-[#949eab]"
                    aria-hidden="true"
                  />
                  Missed (×)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-4 h-0.5 bg-signal" aria-hidden="true" />
                  Zone avg %
                </span>
              </div>
            )}
            <span className="text-xs font-mono text-ink-muted tabular-nums">
              #N below bar = order recalled
            </span>
          </div>
        </div>
      )}

      {/* Mode 2: Direct First vs Middle vs Last bar comparison */}
      {mode === 'zones' && (
        <div className="space-y-5 py-2">
          {([session.zones.first, session.zones.middle, session.zones.last] as const).map((zone) => {
            const isTop = zoneMaxPct > 0 && zone.percentage === zoneMaxPct;
            const zoneTitle =
              zone.id === 'first'
                ? 'First words (Primacy)'
                : zone.id === 'middle'
                  ? 'Middle words'
                  : 'Last words (Recency)';

            return (
              <div key={zone.id} className="space-y-2">
                <div className="flex items-baseline justify-between gap-4">
                  <div className="flex flex-wrap items-baseline gap-x-2.5">
                    <span className="text-base font-semibold text-ink">{zoneTitle}</span>
                    <span className="text-xs font-mono text-ink-muted tabular-nums">
                      Positions {zone.rangeLabel}
                    </span>
                    {isTop && (
                      <span className="text-xs font-mono font-medium text-signal">
                        · Strongest zone
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-sm font-semibold text-ink tabular-nums shrink-0">
                    {zone.recalled} / {zone.total} ({zone.percentage}%)
                  </span>
                </div>

                <div className="h-9 w-full bg-chassis border border-line rounded-sm overflow-hidden">
                  <div
                    className={`h-full w-full transition-transform duration-200 origin-left ${
                      isTop ? 'bg-signal' : 'bg-recalled'
                    }`}
                    style={{ transform: `scaleX(${Math.max(zone.percentage / 100, 0)})` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mode 3: Multi-session Serial Position Line Curve */}
      {mode === 'curve' && (
        <div className="space-y-4">
          {matchingSessions.length < 2 ? (
            <div className="py-10 px-4 text-center bg-chassis border border-line rounded-md space-y-2">
              <p className="text-base font-semibold text-ink">
                Complete at least 2 tests with {total} words to unlock your average curve
              </p>
              <p className="text-sm text-ink-muted max-w-md mx-auto">
                Each completed round adds to your personal position-by-position average, revealing
                whether your memory consistently favors the start, middle, or end.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full min-w-[560px] h-auto block"
                role="img"
                aria-label={`Line chart of average recall percentage at each serial position across ${matchingSessions.length} sessions`}
              >
                {/* Zone shading */}
                <rect x={firstRect.x} y={padT} width={firstRect.width} height={plotH} fill="#edf0f3" />
                <rect x={middleRect.x} y={padT} width={middleRect.width} height={plotH} fill="#f9fafb" />
                <rect x={lastRect.x} y={padT} width={lastRect.width} height={plotH} fill="#edf0f3" />

                <text
                  x={firstRect.center}
                  y={18}
                  textAnchor="middle"
                  fill="#525864"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  First
                </text>
                <text
                  x={middleRect.center}
                  y={18}
                  textAnchor="middle"
                  fill="#525864"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Middle
                </text>
                <text
                  x={lastRect.center}
                  y={18}
                  textAnchor="middle"
                  fill="#525864"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Last
                </text>

                {[0, 25, 50, 75, 100].map((pct) => {
                  const y = padT + plotH * (1 - pct / 100);
                  return (
                    <g key={pct}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={svgW - padR}
                        y2={y}
                        stroke={pct === 0 ? '#7c8594' : '#d5dae2'}
                        strokeWidth={pct === 0 ? 1.2 : 1}
                        strokeDasharray={pct === 0 ? undefined : '3 3'}
                      />
                      <text
                        x={padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="#525864"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {pct}%
                      </text>
                    </g>
                  );
                })}

                {/* Area fill under average curve */}
                <polygon
                  points={[
                    `${padL + slotW * 0.5},${padT + plotH}`,
                    ...averageByPos.map(
                      (pt, idx) =>
                        `${padL + idx * slotW + slotW * 0.5},${padT + plotH * (1 - pt.pct / 100)}`
                    ),
                    `${padL + (total - 1) * slotW + slotW * 0.5},${padT + plotH}`,
                  ].join(' ')}
                  fill="rgba(21, 110, 87, 0.14)"
                />

                {/* Curve stroke */}
                <polyline
                  points={averageByPos
                    .map(
                      (pt, idx) =>
                        `${padL + idx * slotW + slotW * 0.5},${padT + plotH * (1 - pt.pct / 100)}`
                    )
                    .join(' ')}
                  fill="none"
                  stroke="#156e57"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {/* Data points & X labels */}
                {averageByPos.map((pt, idx) => {
                  const cx = padL + idx * slotW + slotW * 0.5;
                  const cy = padT + plotH * (1 - pt.pct / 100);
                  return (
                    <g key={pt.position}>
                      <circle cx={cx} cy={cy} r="4.5" fill="#f9fafb" stroke="#156e57" strokeWidth="2.2" />
                      <text
                        x={cx}
                        y={cy - 10}
                        textAnchor="middle"
                        fill="#171a1f"
                        fontSize="9.5"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {pt.pct}%
                      </text>
                      <text
                        x={cx}
                        y={padT + plotH + 18}
                        textAnchor="middle"
                        fill="#171a1f"
                        fontSize="10.5"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {String(pt.position).padStart(2, '0')}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
