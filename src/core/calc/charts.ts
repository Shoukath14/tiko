import { addDays, format, parseISO, subDays } from 'date-fns';
import type { EntryRecord, WeekStart } from '../schema';
import { todayLocalDate } from './dates';
import { getPeriodRange } from './goals';

export type ChartRange = 'week' | 'month' | 'year' | 'all';

export function filterEntriesByRange(
  entries: EntryRecord[],
  range: ChartRange,
  referenceDate: string = todayLocalDate(),
  weekStart: WeekStart = 'monday',
): EntryRecord[] {
  const active = entries.filter((e) => e.deleted_at === null);
  if (range === 'all') {
    return [...active].sort((a, b) => a.local_date.localeCompare(b.local_date));
  }
  const { start, end } = getPeriodRange(range, referenceDate, weekStart);
  return active
    .filter((e) => e.local_date >= start && e.local_date <= end)
    .sort((a, b) => a.local_date.localeCompare(b.local_date));
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  value: number;
  avg7?: number;
}

export function buildNumberSeries(entries: EntryRecord[]): DailySeriesPoint[] {
  const byDate = new Map<string, number[]>();
  for (const e of entries) {
    const val = typeof e.data.value === 'number' ? e.data.value : null;
    if (val === null) continue;
    const list = byDate.get(e.local_date) ?? [];
    list.push(val);
    byDate.set(e.local_date, list);
  }

  const dates = Array.from(byDate.keys()).sort();
  return dates.map((date, idx) => {
    const vals = byDate.get(date) ?? [];
    const value = vals.reduce((s, v) => s + v, 0) / Math.max(1, vals.length);

    // 7-day rolling average
    const windowStart = format(subDays(parseISO(date), 6), 'yyyy-MM-dd');
    let sum = 0;
    let count = 0;
    for (let j = idx; j >= 0; j--) {
      const d = dates[j];
      if (!d || d < windowStart) break;
      const dVals = byDate.get(d) ?? [];
      for (const v of dVals) {
        sum += v;
        count += 1;
      }
    }

    return {
      date,
      label: date.slice(5),
      value: Math.round(value * 100) / 100,
      avg7: count > 0 ? Math.round((sum / count) * 100) / 100 : undefined,
    };
  });
}

export function buildDurationSeries(entries: EntryRecord[]): {
  points: DailySeriesPoint[];
  totalMinutes: number;
} {
  const byDate = new Map<string, number>();
  let totalMinutes = 0;
  for (const e of entries) {
    const mins = typeof e.data.minutes === 'number' ? e.data.minutes : 0;
    totalMinutes += mins;
    byDate.set(e.local_date, (byDate.get(e.local_date) ?? 0) + mins);
  }
  const points = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, label: date.slice(5), value }));
  return { points, totalMinutes };
}

export interface MoneyBreakdown {
  daily: { date: string; label: string; outRupees: number; inRupees: number }[];
  byCategory: { name: string; value: number }[];
  totalOutPaise: number;
  totalInPaise: number;
}

export function buildMoneyChart(entries: EntryRecord[]): MoneyBreakdown {
  const byDate = new Map<string, { outPaise: number; inPaise: number }>();
  const byCat = new Map<string, number>();
  let totalOutPaise = 0;
  let totalInPaise = 0;

  for (const e of entries) {
    const paise = typeof e.data.amount_paise === 'number' ? e.data.amount_paise : 0;
    const dir = e.data.direction === 'in' ? 'in' : 'out';
    const cat = typeof e.data.category === 'string' && e.data.category ? e.data.category : 'Other';

    const day = byDate.get(e.local_date) ?? { outPaise: 0, inPaise: 0 };
    if (dir === 'in') {
      day.inPaise += paise;
      totalInPaise += paise;
    } else {
      day.outPaise += paise;
      totalOutPaise += paise;
      byCat.set(cat, (byCat.get(cat) ?? 0) + paise);
    }
    byDate.set(e.local_date, day);
  }

  const daily = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, d]) => ({
      date,
      label: date.slice(5),
      outRupees: Math.round(d.outPaise / 100),
      inRupees: Math.round(d.inPaise / 100),
    }));

  const byCategory = Array.from(byCat.entries())
    .map(([name, paise]) => ({ name, value: Math.round(paise / 100) }))
    .sort((a, b) => b.value - a.value);

  return { daily, byCategory, totalOutPaise, totalInPaise };
}

export function buildProgressSeries(
  entries: EntryRecord[],
): { date: string; label: string; current: number; total: number; percent: number }[] {
  return [...entries]
    .sort((a, b) => a.local_date.localeCompare(b.local_date))
    .map((e) => {
      const current = typeof e.data.current === 'number' ? e.data.current : 0;
      const total = typeof e.data.total === 'number' && e.data.total > 0 ? e.data.total : 100;
      return {
        date: e.local_date,
        label: e.local_date.slice(5),
        current,
        total,
        percent: Math.min(100, Math.round((current / total) * 100)),
      };
    });
}

export function buildSetsSeries(entries: EntryRecord[]): {
  points: { date: string; label: string; maxWeight: number; volume: number }[];
  bestWeight: number;
  bestVolume: number;
} {
  let bestWeight = 0;
  let bestVolume = 0;

  const byDate = new Map<string, { maxWeight: number; volume: number }>();
  for (const e of entries) {
    const sets = Array.isArray(e.data.sets) ? e.data.sets : [];
    let sessionMax = 0;
    let sessionVol = 0;
    for (const raw of sets) {
      const s = raw as { reps?: unknown; weight?: unknown };
      const reps = typeof s.reps === 'number' ? s.reps : 0;
      const weight = typeof s.weight === 'number' ? s.weight : 0;
      if (weight > sessionMax) sessionMax = weight;
      sessionVol += reps * weight;
    }
    if (sessionMax > bestWeight) bestWeight = sessionMax;
    if (sessionVol > bestVolume) bestVolume = sessionVol;

    const prev = byDate.get(e.local_date) ?? { maxWeight: 0, volume: 0 };
    byDate.set(e.local_date, {
      maxWeight: Math.max(prev.maxWeight, sessionMax),
      volume: prev.volume + sessionVol,
    });
  }

  const points = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, d]) => ({ date, label: date.slice(5), ...d }));

  return { points, bestWeight, bestVolume };
}

export function buildCountByStatus(entries: EntryRecord[], fallbackStatus = 'todo'): {
  name: string;
  count: number;
}[] {
  const counts = new Map<string, number>();
  for (const e of entries) {
    const status = typeof e.data.status === 'string' && e.data.status ? e.data.status : fallbackStatus;
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
}

export function buildDateStatusCounts(
  entries: EntryRecord[],
  today: string = todayLocalDate(),
): { name: string; count: number }[] {
  let done = 0;
  let overdue = 0;
  let upcoming = 0;

  for (const e of entries) {
    if (e.data.done === true) {
      done += 1;
    } else {
      const due = typeof e.data.due_date === 'string' ? e.data.due_date : e.local_date;
      if (due < today) overdue += 1;
      else upcoming += 1;
    }
  }

  return [
    { name: 'Upcoming', count: upcoming },
    { name: 'Done', count: done },
    { name: 'Overdue', count: overdue },
  ];
}

export interface HeatmapCell {
  date: string;
  count: number;
  weekday: number;
}

export function buildHeatmapCells(
  entries: EntryRecord[],
  days = 84,
  today: string = todayLocalDate(),
): HeatmapCell[] {
  const counts = new Map<string, number>();
  for (const e of entries) {
    if (e.data.done === false) continue;
    counts.set(e.local_date, (counts.get(e.local_date) ?? 0) + 1);
  }

  const end = parseISO(today);
  const start = subDays(end, days - 1);
  const cells: HeatmapCell[] = [];
  let cursor = start;

  while (cursor <= end) {
    const ds = format(cursor, 'yyyy-MM-dd');
    cells.push({
      date: ds,
      count: counts.get(ds) ?? 0,
      weekday: cursor.getDay(),
    });
    cursor = addDays(cursor, 1);
  }

  return cells;
}
