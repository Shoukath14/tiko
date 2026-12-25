import { format, parseISO, subDays, subMonths } from 'date-fns';
import type { EntryRecord, TrackerRecord, WeekStart } from '../schema';
import { getPeriodRange } from './goals';

export interface PeriodSummary {
  start: string;
  end: string;
  totalEntries: number;
  habitsDone: number;
  habitsMissed: number;
  durationMinutes: number;
  expensePaise: number;
  incomePaise: number;
}

export interface ReviewComparison {
  current: PeriodSummary;
  previous: PeriodSummary;
}

function summarizeRange(
  entries: EntryRecord[],
  trackerMap: Map<string, TrackerRecord>,
  start: string,
  end: string,
): PeriodSummary {
  const inRange = entries.filter(
    (e) => e.deleted_at === null && e.local_date >= start && e.local_date <= end,
  );

  let habitsDone = 0;
  let habitsMissed = 0;
  let durationMinutes = 0;
  let expensePaise = 0;
  let incomePaise = 0;

  for (const e of inRange) {
    const tracker = trackerMap.get(e.tracker_id);
    if (!tracker) continue;

    if (tracker.kind === 'check') {
      if (e.data.done === false) habitsMissed += 1;
      else habitsDone += 1;
    } else if (tracker.kind === 'duration') {
      if (typeof e.data.minutes === 'number') durationMinutes += e.data.minutes;
    } else if (tracker.kind === 'money') {
      const paise = typeof e.data.amount_paise === 'number' ? e.data.amount_paise : 0;
      if (e.data.direction === 'in') incomePaise += paise;
      else expensePaise += paise;
    }
  }

  return {
    start,
    end,
    totalEntries: inRange.length,
    habitsDone,
    habitsMissed,
    durationMinutes,
    expensePaise,
    incomePaise,
  };
}

export function buildReviewComparison(params: {
  period: 'week' | 'month';
  referenceDate: string;
  weekStart: WeekStart;
  entries: EntryRecord[];
  trackers: TrackerRecord[];
}): ReviewComparison {
  const trackerMap = new Map(params.trackers.map((t) => [t.id, t]));
  const currentRange = getPeriodRange(params.period, params.referenceDate, params.weekStart);

  const prevRefDate =
    params.period === 'week'
      ? format(subDays(parseISO(currentRange.start), 1), 'yyyy-MM-dd')
      : format(subMonths(parseISO(currentRange.start), 1), 'yyyy-MM-dd');
  const prevRange = getPeriodRange(params.period, prevRefDate, params.weekStart);

  return {
    current: summarizeRange(params.entries, trackerMap, currentRange.start, currentRange.end),
    previous: summarizeRange(params.entries, trackerMap, prevRange.start, prevRange.end),
  };
}
