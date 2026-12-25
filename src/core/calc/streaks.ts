import { addDays, format, parseISO } from 'date-fns';
import type { TrackerSchedule } from '../schema';
import { todayLocalDate } from './dates';

export interface StreakResult {
  current: number;
  best: number;
}

function isScheduledDay(date: Date, schedule: TrackerSchedule | undefined): boolean {
  if (!schedule?.days || schedule.days.length === 0) {
    return true;
  }
  return schedule.days.includes(date.getDay());
}

/**
 * Computes current and best streaks over scheduled days only.
 * A miss never deletes history; unscheduled days are skipped without breaking a streak.
 */
export function calculateStreak(params: {
  completedDates: Iterable<string>;
  schedule?: TrackerSchedule;
  today?: string;
}): StreakResult {
  const completedSet = new Set(params.completedDates);
  const todayStr = params.today ?? todayLocalDate();
  const schedule = params.schedule;

  if (completedSet.size === 0) {
    return { current: 0, best: 0 };
  }

  const sorted = Array.from(completedSet).sort();
  const earliestStr = sorted[0] ?? todayStr;
  const latestStr = sorted[sorted.length - 1] ?? todayStr;
  const endStr = latestStr > todayStr ? latestStr : todayStr;

  let cursor = parseISO(earliestStr);
  const endDate = parseISO(endStr);

  let running = 0;
  let best = 0;

  while (cursor <= endDate) {
    const ds = format(cursor, 'yyyy-MM-dd');
    if (isScheduledDay(cursor, schedule)) {
      if (completedSet.has(ds)) {
        running += 1;
        if (running > best) best = running;
      } else if (ds < todayStr) {
        running = 0;
      }
    } else if (completedSet.has(ds)) {
      // Bonus completion on an unscheduled day still counts toward streak without penalizing misses
      running += 1;
      if (running > best) best = running;
    }
    cursor = addDays(cursor, 1);
  }

  // Compute current streak walking backwards from today
  let current = 0;
  let backCursor = parseISO(todayStr);
  const earliestDate = parseISO(earliestStr);

  while (backCursor >= earliestDate) {
    const ds = format(backCursor, 'yyyy-MM-dd');
    if (completedSet.has(ds)) {
      current += 1;
    } else if (isScheduledDay(backCursor, schedule)) {
      // If today is scheduled and not yet logged, don't break streak before checking yesterday
      if (ds !== todayStr) {
        break;
      }
    }
    backCursor = addDays(backCursor, -1);
  }

  return { current, best };
}
