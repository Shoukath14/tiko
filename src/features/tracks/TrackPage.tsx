import { useMemo, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Plus, Trash2, Upload } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import {
  createTopic,
  deleteTopic,
  restoreTopic,
  updateTopic,
  updateTrack,
} from '../../core/actions';
import { db } from '../../core/db';
import type { TopicRecord } from '../../core/schema';
import { getKindModule } from '../../kinds/registry';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { useToast } from '../../ui/Toast';
import { CsvImportModal } from './CsvImportModal';

const TOPIC_STATUSES = ['todo', 'doing', 'done', 'revise'] as const;

export function TrackPage() {
  const { trackId } = useParams<{ trackId: string }>();
  const { showToast } = useToast();

  const [newTopicName, setNewTopicName] = useState('');
  const [subtopicParentId, setSubtopicParentId] = useState<string | null>(null);
  const [newSubtopicName, setNewSubtopicName] = useState('');
  const [csvOpen, setCsvOpen] = useState(false);

  const data = useLiveQuery(async () => {
    if (!trackId) return null;
    const [track, topics, categories, entries, trackers] = await Promise.all([
      db.tracks.get(trackId),
      db.topics
        .where('track_id')
        .equals(trackId)
        .filter((t) => t.deleted_at === null)
        .sortBy('sort'),
      db.categories.filter((c) => c.deleted_at === null).sortBy('sort'),
      db.entries
        .where('track_id')
        .equals(trackId)
        .filter((e) => e.deleted_at === null)
        .toArray(),
      db.trackers.filter((t) => t.deleted_at === null).toArray(),
    ]);
    if (!track || track.deleted_at !== null) {
      return { track: null, topics: [], categories: [], entries: [], trackerMap: new Map() };
    }
    entries.sort((a, b) => b.local_date.localeCompare(a.local_date));
    return {
      track,
      topics,
      categories,
      entries,
      trackerMap: new Map(trackers.map((t) => [t.id, t])),
    };
  }, [trackId]);

  const topTopics = useMemo(
    () => (data?.topics ?? []).filter((t) => t.parent_id === null),
    [data?.topics],
  );

  const subtopicsByParent = useMemo(() => {
    const map = new Map<string, TopicRecord[]>();
    for (const t of data?.topics ?? []) {
      if (t.parent_id) {
        const list = map.get(t.parent_id) ?? [];
        list.push(t);
        map.set(t.parent_id, list);
      }
    }
    return map;
  }, [data?.topics]);

  if (data === undefined) {
    return <p className="text-sm text-muted">Loading track...</p>;
  }

  if (!data || !data.track) {
    return (
      <EmptyState
        title="Track not found"
        description="This track may have been deleted."
        action={
          <Link to="/all" className="text-sm font-medium text-accent no-underline hover:underline">
            Back to All
          </Link>
        }
      />
    );
  }

  const { track, topics, categories, entries, trackerMap } = data;
  const doneCount = topics.filter((t) => t.status === 'done').length;
  const pct = topics.length > 0 ? Math.round((doneCount / topics.length) * 100) : 0;

  const handleAddTopic = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTopicName.trim();
    if (!trimmed) return;
    await createTopic({
      track_id: track.id,
      parent_id: null,
      name: trimmed,
      sort: topics.length,
    });
    setNewTopicName('');
  };

  const handleAddSubtopic = async (e: FormEvent, parentId: string) => {
    e.preventDefault();
    const trimmed = newSubtopicName.trim();
    if (!trimmed) return;
    await createTopic({
      track_id: track.id,
      parent_id: parentId,
      name: trimmed,
      sort: topics.length,
    });
    setNewSubtopicName('');
    setSubtopicParentId(null);
  };

  const handleDeleteTopic = async (topic: TopicRecord) => {
    await deleteTopic(topic.id);
    showToast({
      message: `Deleted "${topic.name}"`,
      onUndo: async () => {
        await restoreTopic(topic.id);
      },
    });
  };

  return (
    <section aria-labelledby="track-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            to={`/category/${track.category_id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted no-underline hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to category</span>
          </Link>
          <h1 id="track-heading" className="font-display text-2xl font-bold tracking-tight">
            {track.name}
          </h1>
        </div>

        <Button variant="secondary" onClick={() => setCsvOpen(true)}>
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>Import CSV</span>
        </Button>
      </div>

      {/* Track settings & progress */}
      <Card className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Category"
            value={track.category_id}
            onChange={(e) => void updateTrack(track.id, { category_id: e.target.value })}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            label="Status"
            value={track.status}
            onChange={(e) =>
              void updateTrack(track.id, {
                status: e.target.value as 'active' | 'paused' | 'done' | 'archived',
              })
            }
          >
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="done">Done</option>
            <option value="archived">Archived</option>
          </Select>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="text-muted">
              Progress: {doneCount} / {topics.length} topics done
            </span>
            <span className="font-medium text-accent">{pct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-raised">
            <div
              className="h-full rounded-full bg-accent transition-all duration-150"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Topics list */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-semibold text-text">Topics</h2>

        <form onSubmit={(e) => void handleAddTopic(e)} className="flex gap-2">
          <div className="flex-1">
            <Input
              aria-label="New topic"
              placeholder="Add topic..."
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={!newTopicName.trim()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </Button>
        </form>

        {topTopics.length === 0 ? (
          <EmptyState
            title="No topics yet"
            description="Add topics above or import a syllabus CSV."
          />
        ) : (
          <div className="space-y-2.5">
            {topTopics.map((topic) => {
              const children = subtopicsByParent.get(topic.id) ?? [];
              return (
                <Card key={topic.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-text">{topic.name}</p>
                      <p className="text-xs text-muted tabular-nums">
                        {topic.target_date ? `Target: ${topic.target_date}` : ''}
                        {topic.target_date && topic.est_hours !== null ? ' · ' : ''}
                        {topic.est_hours !== null ? `${topic.est_hours}h est` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {TOPIC_STATUSES.map((st) => (
                        <Chip
                          key={st}
                          active={topic.status === st}
                          onClick={() => void updateTopic(topic.id, { status: st })}
                        >
                          <span className="capitalize">{st}</span>
                        </Chip>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setSubtopicParentId((cur) => (cur === topic.id ? null : topic.id))
                        }
                        aria-label={`Add subtopic to ${topic.name}`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs text-muted hover:bg-raised hover:text-text cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Subtopic</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteTopic(topic)}
                        aria-label={`Delete topic ${topic.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-danger/15 hover:text-danger cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {subtopicParentId === topic.id ? (
                    <form
                      onSubmit={(e) => void handleAddSubtopic(e, topic.id)}
                      className="flex gap-2 pl-4"
                    >
                      <div className="flex-1">
                        <Input
                          aria-label="New subtopic"
                          placeholder="Subtopic name..."
                          value={newSubtopicName}
                          onChange={(e) => setNewSubtopicName(e.target.value)}
                          autoFocus
                        />
                      </div>
                      <Button type="submit" disabled={!newSubtopicName.trim()}>
                        Add
                      </Button>
                    </form>
                  ) : null}

                  {children.length > 0 ? (
                    <div className="space-y-2 border-l-2 border-border pl-4">
                      {children.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-bg px-3 py-2"
                        >
                          <div>
                            <p className="text-sm text-text">{sub.name}</p>
                            <p className="text-xs text-muted tabular-nums">
                              {sub.target_date ?? ''}
                              {sub.target_date && sub.est_hours !== null ? ' · ' : ''}
                              {sub.est_hours !== null ? `${sub.est_hours}h` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            {TOPIC_STATUSES.map((st) => (
                              <Chip
                                key={st}
                                active={sub.status === st}
                                onClick={() => void updateTopic(sub.id, { status: st })}
                              >
                                <span className="capitalize">{st}</span>
                              </Chip>
                            ))}
                            <button
                              type="button"
                              onClick={() => void handleDeleteTopic(sub)}
                              aria-label={`Delete subtopic ${sub.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-danger/15 hover:text-danger cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Linked entries */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-semibold text-text">Linked entries</h2>
        {entries.length === 0 ? (
          <p className="text-sm text-muted">
            No entries linked to this track yet. Pick this track in Quick Add to link entries.
          </p>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => {
              const tracker = trackerMap.get(entry.tracker_id);
              if (!tracker) return null;
              const mod = getKindModule(tracker.kind);
              if (!mod) return null;
              return (
                <Card key={entry.id} className="space-y-1">
                  <p className="text-xs text-muted tabular-nums">
                    {tracker.name} · {entry.local_date}
                  </p>
                  <mod.Row tracker={tracker} entry={entry} />
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <CsvImportModal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        trackId={track.id}
        existingTopics={topics}
      />
    </section>
  );
}
