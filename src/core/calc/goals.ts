import {
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from 'date-fns';
import type { EntryRecord, GoalRecord, WeekStart } from '../schema';
import { todayLocalDate } from './dates';

export interface PeriodRange {
  start: string;
  end: string;
  totalDays: number;
  elapsedDays: number;
  elapsedFraction: number;
}

function weekStartsOnIndex(weekStart: WeekStart): 0 | 1 | 6 {
  if (weekStart === 'sunday') return 0;
  if (weekStart === 'saturday') return 6;
  return 1;
}

export function getPeriodRange(
  period: GoalRecord['period'],
  referenceDate: string = todayLocalDate(),
  weekStart: WeekStart = 'monday',
): PeriodRange {
  const ref = parseISO(referenceDate);
  let startDate: Date;
  let endDate: Date;

  if (period === 'day') {
    startDate = ref;
    endDate = ref;
  } else if (period === 'week') {
    const weekStartsOn = weekStartsOnIndex(weekStart);
    startDate = startOfWeek(ref, { weekStartsOn });
    endDate = endOfWeek(ref, { weekStartsOn });
  } else if (period === 'month') {
    startDate = startOfMonth(ref);
    endDate = endOfMonth(ref);
  } else {
    startDate = startOfYear(ref);
    endDate = endOfYear(ref);
  }

  const totalDays = Math.max(1, differenceInCalendarDays(endDate, startDate) + 1);
  const rawElapsed = differenceInCalendarDays(ref, startDate) + 1;
  const elapsedDays = Math.min(totalDays, Math.max(1, rawElapsed));

  return {
    start: format(startDate, 'yyyy-MM-dd'),
    end: format(endDate, 'yyyy-MM-dd'),
    totalDays,
    elapsedDays,
    elapsedFraction: elapsedDays / totalDays,
  };
}

export interface GoalEvaluation {
  actual: number;
  target: number;
  percent: number;
  expectedPace: number;
  paceStatus: 'completed' | 'ahead' | 'on_pace' | 'behind';
  range: PeriodRange;
}

function readNumericField(entry: EntryRecord, field: string | null): number {
  if (!field) return 0;
  const top = entry.data[field];
  if (typeof top === 'number' && Number.isFinite(top)) return top;
  const custom = entry.data.custom;
  if (custom && typeof custom === 'object' && !Array.isArray(custom)) {
    const val = custom[field];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
  }
  return 0;
}

export function evaluateGoal(
  goal: GoalRecord,
  entries: EntryRecord[],
  referenceDate: string = todayLocalDate(),
  weekStart: WeekStart = 'monday',
): GoalEvaluation {
  const range = getPeriodRange(goal.period, referenceDate, weekStart);
  const trackerSet = new Set(goal.tracker_ids);

  const matching = entries.filter((e) => {
    if (e.deleted_at !== null) return false;
    if (!trackerSet.has(e.tracker_id)) return false;
    if (goal.track_id !== null && e.track_id !== goal.track_id) return false;
    return e.local_date >= range.start && e.local_date <= range.end;
  });

  let actual: number;
  if (goal.metric === 'count') {
    actual = matching.length;
  } else if (goal.metric === 'sum') {
    actual = matching.reduce((sum, e) => sum + readNumericField(e, goal.field), 0);
  } else {
    const days = new Set<string>();
    for (const e of matching) {
      if (e.data.done !== false) {
        days.add(e.local_date);
      }
    }
    actual = days.size;
  }

  const percent = goal.target > 0 ? Math.min(100, Math.round((actual / goal.target) * 100)) : 0;
  const expectedPace = Math.round(goal.target * range.elapsedFraction * 10) / 10;

  let paceStatus: GoalEvaluation['paceStatus'] = 'on_pace';
  if (actual >= goal.target) {
    paceStatus = 'completed';
  } else if (actual > expectedPace) {
    paceStatus = 'ahead';
  } else if (actual < expectedPace) {
    paceStatus = 'behind';
  }

  return {
    actual,
    target: goal.target,
    percent,
    expectedPace,
    paceStatus,
    range,
  };
}
