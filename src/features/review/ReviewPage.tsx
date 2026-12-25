import { useState, type FormEvent } from 'react';
import { addDays, addMonths, format, parseISO, subDays, subMonths } from 'date-fns';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { createEntry } from '../../core/actions';
import { todayLocalDate } from '../../core/calc/dates';
import { formatPaiseToINR } from '../../core/calc/money';
import { buildReviewComparison } from '../../core/calc/review';
import { db, starterTrackerId } from '../../core/db';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Chip } from '../../ui/Chip';
import { Input } from '../../ui/Input';

function deltaLabel(current: number, previous: number, unit = ''): string {
  const diff = current - previous;
  if (diff === 0) return 'Same as previous';
  const sign = diff > 0 ? '+' : '';
  return `${sign}${diff}${unit} vs prev`;
}

export function ReviewPage() {
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [refDate, setRefDate] = useState(() => todayLocalDate());
  const [winText, setWinText] = useState('');
  const [winKind, setWinKind] = useState<'Win' | 'Blocker'>('Win');

  const winsTrackerId = starterTrackerId('goals-and-review', 'wins-and-blockers');

  const data = useLiveQuery(async () => {
    const [entries, trackers, settings] = await Promise.all([
      db.entries.filter((e) => e.deleted_at === null).toArray(),
      db.trackers.filter((t) => t.deleted_at === null).toArray(),
      db.settings.filter((s) => s.deleted_at === null).first(),
    ]);
    const weekStart = settings?.week_start ?? 'monday';
    const comparison = buildReviewComparison({
      period,
      referenceDate: refDate,
      weekStart,
      entries,
      trackers,
    });

    const winsEntries = entries
      .filter(
        (e) =>
          e.tracker_id === winsTrackerId &&
          e.local_date >= comparison.current.start &&
          e.local_date <= comparison.current.end,
      )
      .sort((a, b) => b.local_date.localeCompare(a.local_date));

    return { comparison, winsEntries };
  }, [period, refDate, winsTrackerId]);

  const shiftPeriod = (dir: -1 | 1) => {
    const d = parseISO(refDate);
    const next =
      period === 'week'
        ? dir === -1
          ? subDays(d, 7)
          : addDays(d, 7)
        : dir === -1
          ? subMonths(d, 1)
          : addMonths(d, 1);
    setRefDate(format(next, 'yyyy-MM-dd'));
  };

  const handleAddWinOrBlocker = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = winText.trim();
    if (!trimmed) return;
    await createEntry({
      tracker_id: winsTrackerId,
      local_date: todayLocalDate(),
      data: {
        title: trimmed,
        status: winKind.toLowerCase(),
        note: '',
      },
    });
    setWinText('');
  };

  return (
    <section aria-labelledby="review-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 id="review-heading" className="font-display text-2xl font-bold tracking-tight">
            Review
          </h1>
          <p className="mt-1 text-sm text-muted">
            Completed, missed, totals, and period comparisons.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Chip active={period === 'week'} onClick={() => setPeriod('week')}>
            Weekly
          </Chip>
          <Chip active={period === 'month'} onClick={() => setPeriod('month')}>
            Monthly
          </Chip>
        </div>
      </div>

      {!data ? (
        <p className="text-sm text-muted">Loading review...</p>
      ) : (
        <>
          <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              aria-label="Previous period"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-raised hover:text-text cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="font-display text-sm font-semibold tabular-nums text-text">
              {data.comparison.current.start} → {data.comparison.current.end}
            </span>
            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              aria-label="Next period"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-raised hover:text-text cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="space-y-1">
              <p className="text-xs text-muted">Entries logged</p>
              <p className="font-display text-2xl font-bold tabular-nums text-text">
                {data.comparison.current.totalEntries}
              </p>
              <p className="text-xs text-muted tabular-nums">
                {deltaLabel(
                  data.comparison.current.totalEntries,
                  data.comparison.previous.totalEntries,
                )}
              </p>
            </Card>

            <Card className="space-y-1">
              <p className="text-xs text-muted">Habits</p>
              <p className="font-display text-2xl font-bold tabular-nums text-accent">
                {data.comparison.current.habitsDone} done
              </p>
              <p className="text-xs text-muted tabular-nums">
                {data.comparison.current.habitsMissed} missed ·{' '}
                {deltaLabel(
                  data.comparison.current.habitsDone,
                  data.comparison.previous.habitsDone,
                )}
              </p>
            </Card>

            <Card className="space-y-1">
              <p className="text-xs text-muted">Focus / Time</p>
              <p className="font-display text-2xl font-bold tabular-nums text-text">
                {Math.round((data.comparison.current.durationMinutes / 60) * 10) / 10}h
              </p>
              <p className="text-xs text-muted tabular-nums">
                {deltaLabel(
                  data.comparison.current.durationMinutes,
                  data.comparison.previous.durationMinutes,
                  'm',
                )}
              </p>
            </Card>

            <Card className="space-y-1">
              <p className="text-xs text-muted">Expenses</p>
              <p className="font-display text-2xl font-bold tabular-nums text-text">
                {formatPaiseToINR(data.comparison.current.expensePaise)}
              </p>
              <p className="text-xs text-muted tabular-nums">
                Income: {formatPaiseToINR(data.comparison.current.incomePaise)}
              </p>
            </Card>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-text">
              Wins &amp; blockers
            </h2>
            <form onSubmit={(e) => void handleAddWinOrBlocker(e)} className="flex flex-wrap gap-2">
              <div className="flex gap-1.5">
                <Chip active={winKind === 'Win'} onClick={() => setWinKind('Win')}>
                  Win
                </Chip>
                <Chip active={winKind === 'Blocker'} onClick={() => setWinKind('Blocker')}>
                  Blocker
                </Chip>
              </div>
              <div className="flex-1 min-w-48">
                <Input
                  aria-label="Add win or blocker"
                  placeholder={`Log a ${winKind.toLowerCase()}...`}
                  value={winText}
                  onChange={(e) => setWinText(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={!winText.trim()}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add</span>
              </Button>
            </form>

            {data.winsEntries.length > 0 ? (
              <div className="space-y-2">
                {data.winsEntries.map((entry) => (
                  <Card key={entry.id} className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-text">
                        {typeof entry.data.title === 'string' ? entry.data.title : ''}
                      </p>
                      <p className="text-xs text-muted tabular-nums">{entry.local_date}</p>
                    </div>
                    <span className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-xs capitalize text-muted">
                      {typeof entry.data.status === 'string' ? entry.data.status : 'win'}
                    </span>
                  </Card>
                ))}
              </div>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
