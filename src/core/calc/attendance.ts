export interface AttendanceInput {
  present: number;
  absent: number;
  cancelled?: number;
  /** Minimum attendance ratio in (0, 1), default 0.75 (75%) */
  minRatio?: number;
}

export interface AttendanceResult {
  present: number;
  absent: number;
  cancelled: number;
  total: number;
  ratio: number;
  percent: number;
  minRatio: number;
  status: 'safe' | 'low';
  canMiss: number;
  mustAttend: number;
}

/**
 * Computes attendance percentage and buffer/deficit per 02-REQUIREMENTS.md.
 * Cancelled classes are ignored. Returns null when total === 0 (no classes yet).
 */
export function calculateAttendance({
  present,
  absent,
  cancelled = 0,
  minRatio = 0.75,
}: AttendanceInput): AttendanceResult | null {
  const total = present + absent;
  if (total <= 0) {
    return null;
  }

  const clampedMin = Math.min(0.99, Math.max(0.01, minRatio));
  const ratio = present / total;
  const percent = Math.round(ratio * 1000) / 10;

  if (ratio >= clampedMin) {
    const canMiss = Math.max(0, Math.floor(present / clampedMin - total));
    return {
      present,
      absent,
      cancelled,
      total,
      ratio,
      percent,
      minRatio: clampedMin,
      status: 'safe',
      canMiss,
      mustAttend: 0,
    };
  }

  const mustAttend = Math.max(
    0,
    Math.ceil((clampedMin * total - present) / (1 - clampedMin)),
  );
  return {
    present,
    absent,
    cancelled,
    total,
    ratio,
    percent,
    minRatio: clampedMin,
    status: 'low',
    canMiss: 0,
    mustAttend,
  };
}
