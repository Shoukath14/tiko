import { useMemo, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ChevronRight, FolderKanban, Plus } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { createTrack } from '../../core/actions';
import { calculateAttendance } from '../../core/calc/attendance';
import { db } from '../../core/db';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Input } from '../../ui/Input';
import { TrackerBuilderModal } from '../custom/TrackerBuilderModal';

export function CategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const [createTrackerOpen, setCreateTrackerOpen] = useState(false);
  const [newTrackName, setNewTrackName] = useState('');

  const data = useLiveQuery(async () => {
    if (!categoryId) return null;
    const [category, trackers, tracks] = await Promise.all([
      db.categories.get(categoryId),
      db.trackers
        .filter((t) => t.category_id === categoryId && t.deleted_at === null && !t.hidden)
        .toArray(),
      db.tracks
        .filter((tr) => tr.category_id === categoryId && tr.deleted_at === null)
        .toArray(),
    ]);
    if (!category || category.deleted_at !== null) {
      return { category: null, trackers: [], tracks: [], attendanceEntries: [] };
    }
    trackers.sort((a, b) => a.name.localeCompare(b.name));
    tracks.sort((a, b) => a.name.localeCompare(b.name));

    const attendanceTracker = trackers.find(
      (t) => Array.isArray(t.config.statuses) && t.config.statuses.includes('present'),
    );
    const attendanceEntries = attendanceTracker
      ? await db.entries
          .where('tracker_id')
          .equals(attendanceTracker.id)
          .filter((e) => e.deleted_at === null)
          .toArray()
      : [];

    return { category, trackers, tracks, attendanceEntries };
  }, [categoryId]);

  const attendanceSummary = useMemo(() => {
    if (!data || data.attendanceEntries.length === 0) return [];
    const bySubject = new Map<string, { label: string; present: number; absent: number; cancelled: number }>();
    const trackNames = new Map(data.tracks.map((t) => [t.id, t.name]));

    for (const entry of data.attendanceEntries) {
      const key = entry.track_id ?? 'overall';
      const label = entry.track_id ? (trackNames.get(entry.track_id) ?? 'Subject') : 'Overall';
      const bucket = bySubject.get(key) ?? { label, present: 0, absent: 0, cancelled: 0 };
      const status = entry.data.status;
      if (status === 'present') bucket.present += 1;
      else if (status === 'absent') bucket.absent += 1;
      else if (status === 'cancelled') bucket.cancelled += 1;
      bySubject.set(key, bucket);
    }

    return Array.from(bySubject.values())
      .map((b) => ({ label: b.label, result: calculateAttendance(b) }))
      .filter((item): item is { label: string; result: NonNullable<typeof item.result> } => item.result !== null);
  }, [data]);

  const handleCreateTrack = async (e: FormEvent) => {
    e.preventDefault();
    if (!data?.category) return;
    const trimmed = newTrackName.trim();
    if (!trimmed) return;
    await createTrack({ category_id: data.category.id, name: trimmed });
    setNewTrackName('');
  };

  if (data === undefined) {
    return <p className="text-sm text-muted">Loading category...</p>;
  }

  if (!data || !data.category) {
    return (
      <EmptyState
        title="Category not found"
        description="This category may have been deleted."
        action={
          <Link to="/all" className="text-sm font-medium text-accent no-underline hover:underline">
            Back to All
          </Link>
        }
      />
    );
  }

  return (
    <section aria-labelledby="category-heading" className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/all"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted no-underline hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>All categories</span>
          </Link>
          <h1 id="category-heading" className="font-display text-2xl font-bold tracking-tight">
            {data.category.name}
          </h1>
        </div>

        <Button onClick={() => setCreateTrackerOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New tracker</span>
        </Button>
      </div>

      {/* Attendance Summary (when classes exist) */}
      {attendanceSummary.length > 0 ? (
        <div className="space-y-3">
          <h2 className="font-display text-base font-semibold text-text">Attendance</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {attendanceSummary.map(({ label, result }) => (
              <Card key={label} className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-text">{label}</p>
                  <p className="text-xs text-muted tabular-nums">
                    {result.present}/{result.total} attended
                    {result.status === 'safe'
                      ? ` · Can miss ${result.canMiss}`
                      : ` · Must attend ${result.mustAttend} in a row`}
                  </p>
                </div>
                <span
                  className={`font-display text-lg font-bold tabular-nums ${
                    result.status === 'safe' ? 'text-accent' : 'text-danger'
                  }`}
                >
                  {result.percent}%
                </span>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* Tracks */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-semibold text-text">Tracks</h2>
        <form onSubmit={(e) => void handleCreateTrack(e)} className="flex gap-2">
          <div className="flex-1 sm:max-w-xs">
            <Input
              aria-label="New track name"
              placeholder="New track (e.g. CSE211, DSA)..."
              value={newTrackName}
              onChange={(e) => setNewTrackName(e.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary" disabled={!newTrackName.trim()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add track</span>
          </Button>
        </form>

        {data.tracks.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.tracks.map((track) => (
              <Link key={track.id} to={`/track/${track.id}`} className="block no-underline">
                <Card className="flex min-h-14 items-center justify-between transition-colors duration-150 hover:border-accent/60 hover:bg-raised">
                  <div className="flex items-center gap-2.5">
                    <FolderKanban className="h-4 w-4 text-accent" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-text">{track.name}</p>
                      <p className="text-xs capitalize text-muted">{track.status}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted" aria-hidden="true" />
                </Card>
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {/* Trackers */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-semibold text-text">Trackers</h2>
        {data.trackers.length === 0 ? (
          <EmptyState
            title="No trackers yet"
            description="Create a custom tracker in this category."
            action={
              <Button onClick={() => setCreateTrackerOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>New tracker</span>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.trackers.map((tracker) => (
              <Link
                key={tracker.id}
                to={`/tracker/${tracker.id}`}
                className="block no-underline"
              >
                <Card className="flex min-h-16 items-center justify-between transition-colors duration-150 hover:border-accent/60 hover:bg-raised">
                  <div>
                    <h3 className="font-display text-base font-semibold text-text">
                      {tracker.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="rounded-full border border-border bg-bg px-2 py-0.5 text-[11px] font-medium text-muted">
                        {tracker.kind}
                      </span>
                      {tracker.fields.filter((f) => !f.hidden).length > 0 ? (
                        <span className="text-[11px] text-muted tabular-nums">
                          +{tracker.fields.filter((f) => !f.hidden).length} fields
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted" aria-hidden="true" />
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      <TrackerBuilderModal
        open={createTrackerOpen}
        onClose={() => setCreateTrackerOpen(false)}
        categoryId={data.category.id}
      />
    </section>
  );
}
