import type { TravelMode, TravelStatus } from '@mysuru/shared';
import { useState } from 'react';

export interface DottedJourneyTrackProps {
  avatarEmoji: string;
  originCity: string;
  mode: TravelMode;
  transportRef: string | null;
  boardingAt: string | null;
  arrivalCity: string | null;
  arrivalAt: string | null;
  campusEta: string | null;
  status: TravelStatus;
  progress: number;
}

const MILESTONES = [
  { label: 'Origin', pct: 0 },
  { label: 'Transit', pct: 38 },
  { label: 'Mysuru', pct: 72 },
  { label: 'Infosys', pct: 100 },
] as const;

function formatShortTime(iso: string | null): string {
  if (!iso) return 'TBD';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Horizontal dashed journey track with 4 milestone nodes, floating emoji pin,
 * and hover/tap tooltip showing transport mode, reference, and ETA details.
 */
export function DottedJourneyTrack({
  avatarEmoji,
  originCity,
  mode,
  transportRef,
  boardingAt,
  arrivalCity,
  arrivalAt,
  campusEta,
  status,
  progress,
}: DottedJourneyTrackProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const clamped = Math.max(4, Math.min(96, progress));

  return (
    <div
      className="relative mt-2.5 select-none pt-3 pb-1"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      onClick={(e) => {
        e.stopPropagation();
        setShowTooltip((prev) => !prev);
      }}
    >
      {/* Tooltip */}
      {showTooltip && (
        <div
          role="tooltip"
          className="absolute -top-11 left-1/2 z-20 w-max max-w-[260px] -translate-x-1/2 rounded-lg border border-white/15 bg-[#0E1117]/95 px-2.5 py-1.5 text-[11px] text-white shadow-xl backdrop-blur-md"
        >
          <p className="font-semibold text-[#FFFC00]">
            {mode}
            {transportRef ? ` · ${transportRef}` : ''}
          </p>
          <p className="tabular-nums text-white/75">
            Board: {formatShortTime(boardingAt)} · Campus ETA: {formatShortTime(campusEta || arrivalAt)}
          </p>
        </div>
      )}

      {/* Dashed Track */}
      <div className="relative mx-2 flex items-center">
        <div className="w-full border-t-2 border-dashed border-white/20" />

        {/* 4 Milestone Nodes */}
        {MILESTONES.map((m) => {
          const reached = progress >= m.pct;
          return (
            <div
              key={m.label}
              style={{ left: `${m.pct}%` }}
              className="absolute -translate-x-1/2"
              title={`${m.label} (${m.label === 'Origin' ? originCity : m.label === 'Mysuru' && arrivalCity ? arrivalCity : m.label})`}
            >
              <span
                className={`block h-2 w-2 rounded-full border ${
                  reached
                    ? status === 'ON_CAMPUS'
                      ? 'border-[#22C55E] bg-[#22C55E]'
                      : 'border-[#FFFC00] bg-[#FFFC00]'
                    : 'border-white/30 bg-[#161B24]'
                }`}
              />
            </div>
          );
        })}

        {/* Floating Emoji Pin */}
        <span
          style={{ left: `${clamped}%` }}
          className="absolute -top-3.5 -translate-x-1/2 text-sm leading-none transition-all duration-300"
          aria-label={`Progress ${progress}%`}
        >
          {avatarEmoji}
        </span>
      </div>

      {/* Milestone Labels */}
      <div className="mt-1.5 flex items-center justify-between text-[10px] text-white/45">
        <span className="truncate max-w-[72px]">{originCity}</span>
        <span>Transit</span>
        <span>{arrivalCity || 'MYS'}</span>
        <span className={status === 'ON_CAMPUS' ? 'font-semibold text-[#22C55E]' : ''}>
          Infosys
        </span>
      </div>
    </div>
  );
}
