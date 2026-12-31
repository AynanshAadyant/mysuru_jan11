import { STATUS_PROGRESS_MAP, type TravelMode, type TravelStatus } from './schemas.js';
import type { PhaseState, TravelPhase } from './types.js';

export interface RawTravelPhase {
  id?: string;
  phase_order?: number;
  from_location: string;
  to_location: string;
  mode: TravelMode;
  transport_ref?: string | null;
  start_at: string;
  end_at: string;
  collab_note?: string | null;
}

export interface JourneyProgressResult {
  progress: number;
  total_hours: number;
  elapsed_hours: number;
  phases: TravelPhase[];
}

const MS_PER_HOUR = 3_600_000;

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Formats decimal hours into a compact human-readable string (e.g. `2.75` -> `2h 45m`).
 */
export function formatHoursDuration(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return '0h';
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Computes overall and per-phase travel progress in **hours** based on phase start/end timestamps.
 * Falls back to `STATUS_PROGRESS_MAP[status]` when no valid phase timestamps are present.
 */
export function computeJourneyProgress(
  rawPhases: RawTravelPhase[],
  status: TravelStatus,
  now: Date = new Date(),
): JourneyProgressResult {
  const nowMs = now.getTime();
  const sorted = [...rawPhases].sort((a, b) => (a.phase_order ?? 0) - (b.phase_order ?? 0));

  let minStartMs = Number.POSITIVE_INFINITY;
  let maxEndMs = Number.NEGATIVE_INFINITY;

  const computedPhases: TravelPhase[] = sorted.map((phase, idx) => {
    const startMs = Date.parse(phase.start_at);
    const endMs = Date.parse(phase.end_at);
    const valid = !Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs;

    if (valid) {
      if (startMs < minStartMs) minStartMs = startMs;
      if (endMs > maxEndMs) maxEndMs = endMs;
    }

    const durationMs = valid ? endMs - startMs : 0;
    const elapsedMs = valid ? Math.max(0, Math.min(durationMs, nowMs - startMs)) : 0;
    const durationHours = round1(durationMs / MS_PER_HOUR);
    const elapsedHours = round1(elapsedMs / MS_PER_HOUR);

    let phaseProgress = 0;
    let state: PhaseState = 'UPCOMING';

    if (status === 'ON_CAMPUS') {
      phaseProgress = 100;
      state = 'COMPLETED';
    } else if (valid) {
      if (nowMs >= endMs) {
        phaseProgress = 100;
        state = 'COMPLETED';
      } else if (nowMs > startMs) {
        phaseProgress = Math.max(1, Math.min(99, Math.round((elapsedMs / durationMs) * 100)));
        state = 'ACTIVE';
      } else {
        phaseProgress = 0;
        state = 'UPCOMING';
      }
    }

    return {
      id: phase.id ?? `phase-${idx + 1}`,
      phase_order: phase.phase_order ?? idx + 1,
      from_location: phase.from_location,
      to_location: phase.to_location,
      mode: phase.mode,
      transport_ref: phase.transport_ref ?? null,
      start_at: phase.start_at,
      end_at: phase.end_at,
      collab_note: phase.collab_note ?? null,
      duration_hours: durationHours,
      elapsed_hours: status === 'ON_CAMPUS' ? durationHours : elapsedHours,
      progress: phaseProgress,
      state,
    };
  });

  const hasValidSpan =
    computedPhases.length > 0 &&
    Number.isFinite(minStartMs) &&
    Number.isFinite(maxEndMs) &&
    maxEndMs > minStartMs;

  if (!hasValidSpan) {
    return {
      progress: STATUS_PROGRESS_MAP[status] ?? 5,
      total_hours: 0,
      elapsed_hours: 0,
      phases: computedPhases,
    };
  }

  const totalMs = maxEndMs - minStartMs;
  const totalHours = round1(totalMs / MS_PER_HOUR);

  if (status === 'ON_CAMPUS') {
    return {
      progress: 100,
      total_hours: totalHours,
      elapsed_hours: totalHours,
      phases: computedPhases,
    };
  }

  const elapsedMs = Math.max(0, Math.min(totalMs, nowMs - minStartMs));
  const elapsedHours = round1(elapsedMs / MS_PER_HOUR);
  const progress = Math.max(0, Math.min(100, Math.round((elapsedMs / totalMs) * 100)));

  return {
    progress,
    total_hours: totalHours,
    elapsed_hours: elapsedHours,
    phases: computedPhases,
  };
}
