import { lazy, Suspense, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { deleteEntry, restoreEntry } from '../../core/actions';
import { todayLocalDate } from '../../core/calc/dates';
import { db } from '../../core/db';
import { CustomFieldsSummary } from '../../kinds/customFields';
import { getKindModule } from '../../kinds/registry';
import { TrackerBuilderModal } from '../custom/TrackerBuilderModal';

const TrackerChart = lazy(() =>
  import('../charts/TrackerChart').then((m) => ({ default: m.TrackerChart })),
);

const ENTRY_PAGE_SIZE = 50;
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { Input } from '../../ui/Input';
import { useToast } from '../../ui/Toast';
import { useQuickAdd } from '../add/QuickAddContext';

type DateFilter = 'all' | 'today';

export function TrackerPage() {
  const { trackerId } = useParams<{ trackerId: string }>();
  const { openQuickAdd } = useQuickAdd();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [selectedChartDate, setSelectedChartDate] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(ENTRY_PAGE_SIZE);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const data = useLiveQuery(async () => {
    if (!trackerId) return null;
    const [tracker, entries] = await Promise.all([
      db.trackers.get(trackerId),
      db.entries
        .where('tracker_id')
        .equals(trackerId)
        .filter((e) => e.deleted_at === null)
        .toArray(),
    ]);
    if (!tracker || tracker.deleted_at !== null) {
      return { tracker: null, entries: [] };
    }
    entries.sort((a, b) => {
      if (a.local_date !== b.local_date) {
        return b.local_date.localeCompare(a.local_date);
      }
      return b.occurred_at.localeCompare(a.occurred_at);
    });
    return { tracker, entries };
  }, [trackerId]);

  const kindModule = data?.tracker ? getKindModule(data.tracker.kind) : undefined;

  const entries = data?.entries;
  const filteredEntries = useMemo(() => {
    if (!entries) return [];
    const today = todayLocalDate();
    const q = query.trim().toLowerCase();

    return entries.filter((entry) => {
      if (selectedChartDate && entry.local_date !== selectedChartDate) {
        return false;
      }
      if (dateFilter === 'today' && entry.local_date !== today) {
        return false;
      }
      if (q.length > 0 && kindModule) {
        const text = `${entry.local_date} ${kindModule.getSearchText(entry)}`.toLowerCase();
        return text.includes(q);
      }
      return true;
    });
  }, [entries, dateFilter, query, kindModule, selectedChartDate]);

  const handleDelete = async (entryId: string, trackerName: string) => {
    await deleteEntry(entryId);
    showToast({
      message: `Deleted entry from ${trackerName}`,
      onUndo: async () => {
        await restoreEntry(entryId);
      },
    });
  };

  if (data === undefined) {
    return <p className="text-sm text-muted">Loading tracker...</p>;
  }

  if (!data || !data.tracker) {
    return (
      <EmptyState
        title="Tracker not found"
        description="This tracker may have been deleted."
        action={
          <Link to="/all" className="text-sm font-medium text-accent no-underline hover:underline">
            Back to All
          </Link>
        }
      />
    );
  }

  const { tracker } = data;

  return (
    <section aria-labelledby="tracker-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            to={`/category/${tracker.category_id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted no-underline hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to category</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 id="tracker-heading" className="font-display text-2xl font-bold tracking-tight">
              {tracker.name}
            </h1>
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-muted">
              {tracker.kind}
            </span>
          </div>
        </div>

        {kindModule ? (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setCustomizeOpen(true)}>
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Fields</span>
            </Button>
            <Button onClick={() => openQuickAdd({ trackerId: tracker.id })}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Log</span>
            </Button>
          </div>
        ) : null}
      </div>

      {!kindModule ? (
        <EmptyState
          title={`${tracker.kind} tracker`}
          description="This tracker type will be interactive in Phase 4."
        />
      ) : (
        <>
          <Suspense
            fallback={
              <Card className="flex h-44 items-center justify-center">
                <p className="text-sm text-muted">Loading chart...</p>
              </Card>
            }
          >
            <TrackerChart
              tracker={tracker}
              entries={data.entries}
              selectedDate={selectedChartDate}
              onSelectDate={setSelectedChartDate}
              onAdd={() => openQuickAdd({ trackerId: tracker.id })}
            />
          </Suspense>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="w-full sm:max-w-xs">
              <Input
                type="search"
                placeholder="Filter entries..."
                aria-label="Filter entries"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              {selectedChartDate ? (
                <Chip active onClick={() => setSelectedChartDate(null)}>
                  Date: {selectedChartDate} ×
                </Chip>
              ) : null}
              <Chip active={dateFilter === 'all'} onClick={() => setDateFilter('all')}>
                All dates
              </Chip>
              <Chip active={dateFilter === 'today'} onClick={() => setDateFilter('today')}>
                Today
              </Chip>
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <EmptyState
              title="No entries yet"
              description={`Log your first ${tracker.name.toLowerCase()} entry to start tracking.`}
              action={
                <Button onClick={() => openQuickAdd({ trackerId: tracker.id })}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add entry</span>
                </Button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {filteredEntries.slice(0, visibleLimit).map((entry) => (
                <Card key={entry.id} className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-medium text-muted tabular-nums">
                      {entry.local_date}
                    </p>
                    <kindModule.Row tracker={tracker} entry={entry} />
                    <CustomFieldsSummary fields={tracker.fields} data={entry.data} />
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openQuickAdd({ entry })}
                      aria-label={`Edit entry on ${entry.local_date}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-raised hover:text-text cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(entry.id, tracker.name)}
                      aria-label={`Delete entry on ${entry.local_date}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-danger/15 hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </Card>
              ))}
              {filteredEntries.length > visibleLimit ? (
                <div className="flex flex-col items-center gap-2 pt-2">
                  <p className="text-xs text-muted tabular-nums">
                    Showing {visibleLimit} of {filteredEntries.length} entries
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => setVisibleLimit((prev) => prev + ENTRY_PAGE_SIZE)}
                  >
                    Load {Math.min(ENTRY_PAGE_SIZE, filteredEntries.length - visibleLimit)} more
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </>
      )}

      <TrackerBuilderModal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        categoryId={tracker.category_id}
        tracker={tracker}
        hasEntries={data.entries.length > 0}
      />
    </section>
  );
}
