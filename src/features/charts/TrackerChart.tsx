import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus } from 'lucide-react';
import {
  buildCountByStatus,
  buildDateStatusCounts,
  buildDurationSeries,
  buildHeatmapCells,
  buildMoneyChart,
  buildNumberSeries,
  buildProgressSeries,
  buildSetsSeries,
  filterEntriesByRange,
  type ChartRange,
} from '../../core/calc/charts';
import { formatPaiseToINR } from '../../core/calc/money';
import { calculateStreak } from '../../core/calc/streaks';
import type { EntryRecord, TrackerRecord, WeekStart } from '../../core/schema';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Chip } from '../../ui/Chip';
import { Heatmap } from './Heatmap';

interface TrackerChartProps {
  tracker: TrackerRecord;
  entries: EntryRecord[];
  weekStart?: WeekStart;
  selectedDate?: string | null;
  onSelectDate?: (date: string | null) => void;
  onAdd?: () => void;
}

const RANGES: { id: ChartRange; label: string }[] = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All' },
];

const PIE_COLORS = ['#5EE6A8', '#6AA9FF', '#B49BFF', '#F5B84B', '#9AA1AD', '#F2707A'];

export function TrackerChart({
  tracker,
  entries,
  weekStart = 'monday',
  selectedDate,
  onSelectDate,
  onAdd,
}: TrackerChartProps) {
  const [range, setRange] = useState<ChartRange>('month');

  const rangedEntries = useMemo(
    () => filterEntriesByRange(entries, range, undefined, weekStart),
    [entries, range, weekStart],
  );

  const handlePointClick = (date?: string) => {
    if (!date || !onSelectDate) return;
    onSelectDate(selectedDate === date ? null : date);
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-sm font-semibold text-text">Insights</h2>
        <div className="flex gap-1.5">
          {RANGES.map((r) => (
            <Chip key={r.id} active={range === r.id} onClick={() => setRange(r.id)}>
              {r.label}
            </Chip>
          ))}
        </div>
      </div>

      {rangedEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <p className="text-sm text-muted">No data in this range yet.</p>
          {onAdd ? (
            <Button variant="secondary" onClick={onAdd} className="mt-3">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add entry</span>
            </Button>
          ) : null}
        </div>
      ) : (
        <ChartBody
          tracker={tracker}
          entries={rangedEntries}
          range={range}
          selectedDate={selectedDate}
          onSelectDate={handlePointClick}
        />
      )}
    </Card>
  );
}

function ChartBody({
  tracker,
  entries,
  range,
  selectedDate,
  onSelectDate,
}: {
  tracker: TrackerRecord;
  entries: EntryRecord[];
  range: ChartRange;
  selectedDate?: string | null;
  onSelectDate: (date?: string) => void;
}) {
  if (tracker.kind === 'check') {
    const days = range === 'week' ? 7 : range === 'month' ? 35 : 84;
    const cells = buildHeatmapCells(entries, days);
    const streak = calculateStreak({
      completedDates: entries.filter((e) => e.data.done !== false).map((e) => e.local_date),
      schedule: tracker.schedule,
    });
    return (
      <div className="space-y-3">
        <div className="flex gap-4 text-xs text-muted tabular-nums">
          <span>
            Current streak: <strong className="text-text">{streak.current}d</strong>
          </span>
          <span>
            Best streak: <strong className="text-text">{streak.best}d</strong>
          </span>
        </div>
        <Heatmap cells={cells} selectedDate={selectedDate} onSelectDate={onSelectDate} />
      </div>
    );
  }

  if (tracker.kind === 'number') {
    const points = buildNumberSeries(entries);
    return (
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} onClick={(s) => onSelectDate(s?.activeLabel ? String(points[Number(s.activeTooltipIndex ?? -1)]?.date ?? '') : undefined)}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
            <YAxis stroke="var(--muted)" fontSize={11} width={36} />
            <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }} />
            <Line type="monotone" dataKey="value" name="Value" stroke="var(--accent)" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="avg7" name="7d avg" stroke="var(--muted)" strokeDasharray="4 4" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (tracker.kind === 'scale') {
    const points = buildNumberSeries(entries);
    return (
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
            <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} stroke="var(--muted)" fontSize={11} width={28} />
            <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }} />
            <Line type="monotone" dataKey="value" name="Rating" stroke="var(--accent)" strokeWidth={2} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (tracker.kind === 'duration') {
    const { points, totalMinutes } = buildDurationSeries(entries);
    return (
      <div className="space-y-3">
        <p className="text-xs text-muted tabular-nums">
          Total: <strong className="text-text">{Math.round((totalMinutes / 60) * 10) / 10}h</strong> ({totalMinutes}m)
        </p>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={points}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
              <YAxis stroke="var(--muted)" fontSize={11} width={36} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }} />
              <Bar dataKey="value" name="Minutes" fill="var(--accent)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (tracker.kind === 'money') {
    const { daily, byCategory, totalOutPaise, totalInPaise } = buildMoneyChart(entries);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-4 text-xs text-muted tabular-nums">
          <span>
            Spent: <strong className="text-text">{formatPaiseToINR(totalOutPaise)}</strong>
          </span>
          {totalInPaise > 0 ? (
            <span>
              Income: <strong className="text-accent">{formatPaiseToINR(totalInPaise)}</strong>
            </span>
          ) : null}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
                <YAxis stroke="var(--muted)" fontSize={11} width={44} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }} />
                <Bar dataKey="outRupees" name="Expense (₹)" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="inRupees" name="Income (₹)" fill="var(--muted)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {byCategory.length > 0 ? (
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byCategory}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={38}
                    outerRadius={66}
                    paddingAngle={2}
                  >
                    {byCategory.map((item, idx) => (
                      <Cell key={item.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (tracker.kind === 'progress') {
    const points = buildProgressSeries(entries);
    return (
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
            <YAxis domain={[0, 100]} stroke="var(--muted)" fontSize={11} width={32} />
            <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }} />
            <Line type="monotone" dataKey="percent" name="Progress %" stroke="var(--accent)" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (tracker.kind === 'sets') {
    const { points, bestWeight, bestVolume } = buildSetsSeries(entries);
    return (
      <div className="space-y-3">
        <div className="flex gap-4 text-xs text-muted tabular-nums">
          <span>
            Best weight: <strong className="text-text">{bestWeight} kg</strong>
          </span>
          <span>
            Best volume: <strong className="text-text">{bestVolume} kg</strong>
          </span>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="var(--muted)" fontSize={11} />
              <YAxis stroke="var(--muted)" fontSize={11} width={40} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }} />
              <Line type="monotone" dataKey="maxWeight" name="Max weight" stroke="var(--accent)" strokeWidth={2} />
              <Line type="monotone" dataKey="volume" name="Volume" stroke="var(--muted)" strokeWidth={1.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  const counts =
    tracker.kind === 'date' ? buildDateStatusCounts(entries) : buildCountByStatus(entries);

  return (
    <div className="h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={counts}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="name" stroke="var(--muted)" fontSize={11} />
          <YAxis allowDecimals={false} stroke="var(--muted)" fontSize={11} width={28} />
          <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }} />
          <Bar dataKey="count" name="Items" fill="var(--accent)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
