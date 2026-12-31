import {
  formatHoursDuration,
  type TravelMode,
  type TravelPhase,
  type TravelStatus,
} from '@mysuru/shared';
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
  totalHours?: number;
  elapsedHours?: number;
  phases?: TravelPhase[];
}

const MODE_ICON: Record<TravelMode, string> = {
  FLIGHT: '✈️',
  TRAIN: '🚂',
  BUS: '🚌',
  CAR: '🚗',
  OTHER: '📍',
};

const LEGACY_MILESTONES = [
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
 * Phase-wise journey track displaying each travel leg with hourly duration & progress,
 * plus hover/tap tooltips for departure/arrival timings. Falls back to a 4-milestone
 * track for legacy records without phases.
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
  totalHours = 0,
  elapsedHours = 0,
  phases = [],
}: DottedJourneyTrackProps) {
  const [hoveredPhaseIdx, setHoveredPhaseIdx] = useState<number | null>(null);
  const [showLegacyTooltip, setShowLegacyTooltip] = useState(false);

  if (phases.length > 0) {
    return (
      <div className="mt-3 select-none space-y-2" onClick={(e) => e.stopPropagation()}>
        {/* Hourly Progress Summary */}
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-white/60">
            {phases.length} {phases.length === 1 ? 'phase' : 'phases'}
          </span>
          <span className="tabular-nums font-semibold text-[#FFFC00]">
            {totalHours > 0
              ? `${elapsedHours.toFixed(1)}h / ${totalHours.toFixed(1)}h · ${progress}%`
              : `${progress}%`}
          </span>
        </div>

        {/* Phase-by-Phase Segmented Bar */}
        <div className="flex items-stretch gap-1.5">
          {phases.map((phase, idx) => {
            const isDone = phase.state === 'COMPLETED';
            const isActive = phase.state === 'ACTIVE';
            return (
              <div
                key={phase.id}
                className="relative flex-1 min-w-0"
                onMouseEnter={() => setHoveredPhaseIdx(idx)}
                onMouseLeave={() => setHoveredPhaseIdx(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  setHoveredPhaseIdx((curr) => (curr === idx ? null : idx));
                }}
              >
                {hoveredPhaseIdx === idx && (
                  <div
                    role="tooltip"
                    className="absolute -top-14 left-1/2 z-20 w-max max-w-[240px] -translate-x-1/2 rounded-lg border border-white/15 bg-[#0E1117]/95 px-2.5 py-1.5 text-[11px] text-white shadow-xl backdrop-blur-md"
                  >
                    <p className="font-semibold text-[#FFFC00]">
                      {MODE_ICON[phase.mode]} {phase.from_location} → {phase.to_location}
                    </p>
                    <p className="tabular-nums text-white/75">
                      {formatShortTime(phase.start_at)} → {formatShortTime(phase.end_at)} (
                      {formatHoursDuration(phase.duration_hours)})
                    </p>
                    {phase.transport_ref && (
                      <p className="text-white/60">Ref: {phase.transport_ref}</p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between text-[10px] text-white/55 mb-1">
                  <span className="truncate">
                    {MODE_ICON[phase.mode]} {phase.from_location}
                  </span>
                  <span className="shrink-0 tabular-nums ml-1">
                    {formatHoursDuration(phase.duration_hours)}
                  </span>
                </div>

                <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    style={{ width: `${phase.progress}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${
                      isDone
                        ? 'bg-[#22C55E]'
                        : isActive
                          ? 'bg-[#FFFC00]'
                          : 'bg-white/20'
                    }`}
                  />
                </div>

                <div className="mt-1 flex items-center justify-between text-[10px] text-white/45">
                  <span className="truncate">{idx === phases.length - 1 ? phase.to_location : ''}</span>
                  <span className="tabular-nums">{phase.progress}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Legacy fallback track when no phases are recorded
  const clamped = Math.max(4, Math.min(96, progress));
  return (
    <div
      className="relative mt-2.5 select-none pt-3 pb-1"
      onMouseEnter={() => setShowLegacyTooltip(true)}
      onMouseLeave={() => setShowLegacyTooltip(false)}
      onClick={(e) => {
        e.stopPropagation();
        setShowLegacyTooltip((prev) => !prev);
      }}
    >
      {showLegacyTooltip && (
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

      <div className="relative mx-2 flex items-center">
        <div className="w-full border-t-2 border-dashed border-white/20" />
        {LEGACY_MILESTONES.map((m) => {
          const reached = progress >= m.pct;
          return (
            <div
              key={m.label}
              style={{ left: `${m.pct}%` }}
              className="absolute -translate-x-1/2"
              title={m.label}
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
        <span
          style={{ left: `${clamped}%` }}
          className="absolute -top-3.5 -translate-x-1/2 text-sm leading-none transition-all duration-300"
          aria-label={`Progress ${progress}%`}
        >
          {avatarEmoji}
        </span>
      </div>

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
