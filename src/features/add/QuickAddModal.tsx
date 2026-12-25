import { useMemo, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { createEntry, deleteEntry, updateEntry } from '../../core/actions';
import { todayLocalDate } from '../../core/calc/dates';
import { db, newId } from '../../core/db';
import type { EntryData, EntryRecord, TopicRecord, TrackerRecord } from '../../core/schema';
import { savePhotoBlob } from '../../core/sync/photos';
import { CustomFieldsForm, type PendingPhotoMap } from '../../kinds/customFields';
import { getKindModule, isKindSupported } from '../../kinds/registry';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { ModalShell } from '../../ui/ModalShell';
import { Select } from '../../ui/Select';
import { useToast } from '../../ui/Toast';

const LAST_TRACKER_KEY = 'tiko:last-tracker';

function readLastTrackerId(): string | null {
  try {
    return localStorage.getItem(LAST_TRACKER_KEY);
  } catch {
    return null;
  }
}

function writeLastTrackerId(id: string): void {
  try {
    localStorage.setItem(LAST_TRACKER_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  initialTrackerId?: string;
  editingEntry?: EntryRecord;
}

interface QuickAddFormBodyProps {
  sortedTrackers: TrackerRecord[];
  initialTrackerId?: string;
  editingEntry?: EntryRecord;
  onClose: () => void;
}

function QuickAddFormBody({
  sortedTrackers,
  initialTrackerId,
  editingEntry,
  onClose,
}: QuickAddFormBodyProps) {
  const { showToast } = useToast();

  const initialTracker = useMemo(() => {
    if (editingEntry) {
      return sortedTrackers.find((t) => t.id === editingEntry.tracker_id);
    }
    const lastId = readLastTrackerId();
    return (
      sortedTrackers.find((t) => t.id === initialTrackerId) ??
      sortedTrackers.find((t) => t.id === lastId) ??
      sortedTrackers[0]
    );
  }, [editingEntry, initialTrackerId, sortedTrackers]);

  const [selectedTrackerId, setSelectedTrackerId] = useState<string>(
    () => initialTracker?.id ?? '',
  );
  const [trackId, setTrackId] = useState<string>(() => editingEntry?.track_id ?? '');
  const [topicId, setTopicId] = useState<string>(() => editingEntry?.topic_id ?? '');
  const [localDate, setLocalDate] = useState<string>(
    () => editingEntry?.local_date ?? todayLocalDate(),
  );
  const [data, setData] = useState<EntryData>(() => {
    if (editingEntry) return editingEntry.data;
    if (!initialTracker) return {};
    const mod = getKindModule(initialTracker.kind);
    return mod ? mod.defaultData(initialTracker) : {};
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhotoMap>({});

  const tracks = useLiveQuery(
    () => db.tracks.filter((t) => t.deleted_at === null && t.status !== 'archived').toArray(),
    [],
  );
  const topics = useLiveQuery<TopicRecord[]>(
    () =>
      trackId
        ? db.topics.where('track_id').equals(trackId).filter((t) => t.deleted_at === null).toArray()
        : Promise.resolve([]),
    [trackId],
  );

  const activeTracker = useMemo(
    () => sortedTrackers.find((t) => t.id === selectedTrackerId),
    [sortedTrackers, selectedTrackerId],
  );

  const handleTrackerChange = (nextId: string) => {
    setSelectedTrackerId(nextId);
    setError(null);
    const nextTracker = sortedTrackers.find((t) => t.id === nextId);
    if (nextTracker) {
      const mod = getKindModule(nextTracker.kind);
      setData(mod ? mod.defaultData(nextTracker) : {});
    }
  };

  const kindModule = activeTracker ? getKindModule(activeTracker.kind) : undefined;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeTracker || !kindModule) return;

    const validationError = kindModule.validateData?.(data) ?? null;
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const targetEntryId = editingEntry?.id ?? newId();
      const nextCustom: Record<string, unknown> = {
        ...(data.custom && typeof data.custom === 'object' ? data.custom : {}),
      };
      for (const [fieldId, blob] of Object.entries(pendingPhotos)) {
        const savedBlob = await savePhotoBlob({
          entryId: targetEntryId,
          fieldId,
          blob,
        });
        nextCustom[fieldId] = savedBlob.id;
      }
      const finalData: EntryData =
        Object.keys(nextCustom).length > 0 ? { ...data, custom: nextCustom } : data;

      if (editingEntry) {
        const previousDate = editingEntry.local_date;
        const previousData = editingEntry.data;
        await updateEntry(editingEntry.id, {
          local_date: localDate,
          track_id: trackId || null,
          topic_id: topicId || null,
          data: finalData,
        });
        onClose();
        showToast({
          message: `Updated ${activeTracker.name}`,
          onUndo: async () => {
            await updateEntry(editingEntry.id, {
              local_date: previousDate,
              data: previousData,
            });
          },
        });
      } else {
        writeLastTrackerId(activeTracker.id);
        const created = await createEntry({
          id: targetEntryId,
          tracker_id: activeTracker.id,
          track_id: trackId || null,
          topic_id: topicId || null,
          local_date: localDate,
          data: finalData,
        });
        onClose();
        showToast({
          message: `Saved to ${activeTracker.name}`,
          onUndo: async () => {
            await deleteEntry(created.id);
          },
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      {!editingEntry ? (
        <Select
          label="Tracker"
          value={selectedTrackerId}
          onChange={(e) => handleTrackerChange(e.target.value)}
        >
          {sortedTrackers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      ) : null}

      <Input
        label="Date"
        type="date"
        value={localDate}
        onChange={(e) => setLocalDate(e.target.value)}
      />

      {tracks && tracks.length > 0 ? (
        <div className="grid grid-cols-2 gap-2">
          <Select
            label="Track (optional)"
            value={trackId}
            onChange={(e) => {
              setTrackId(e.target.value);
              setTopicId('');
            }}
          >
            <option value="">None</option>
            {tracks.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.name}
              </option>
            ))}
          </Select>
          {trackId && topics && topics.length > 0 ? (
            <Select
              label="Topic (optional)"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
            >
              <option value="">None</option>
              {topics.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {tp.name}
                </option>
              ))}
            </Select>
          ) : null}
        </div>
      ) : null}

      {activeTracker && kindModule ? (
        <>
          <kindModule.Form
            tracker={activeTracker}
            value={data}
            onChange={(next) => {
              setError(null);
              setData(next);
            }}
          />
          <CustomFieldsForm
            fields={activeTracker.fields}
            value={data}
            onChange={(next) => setData(next)}
            pendingPhotos={pendingPhotos}
            onPendingPhoto={(fieldId, blob) =>
              setPendingPhotos((prev) => ({ ...prev, [fieldId]: blob }))
            }
          />
        </>
      ) : null}

      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Saving...' : editingEntry ? 'Save changes' : 'Save'}
        </Button>
      </div>
    </form>
  );
}

export function QuickAddModal({
  open,
  onClose,
  initialTrackerId,
  editingEntry,
}: QuickAddModalProps) {
  const trackers = useLiveQuery(
    () =>
      db.trackers
        .filter((t) => t.deleted_at === null && !t.hidden && isKindSupported(t.kind))
        .toArray(),
    [],
  );

  const sortedTrackers = useMemo(() => {
    if (!trackers) return [];
    return [...trackers].sort((a, b) => a.name.localeCompare(b.name));
  }, [trackers]);

  const title = editingEntry
    ? `Edit ${sortedTrackers.find((t) => t.id === editingEntry.tracker_id)?.name ?? 'entry'}`
    : 'Quick Add';

  const formKey = `${editingEntry?.id ?? 'new'}:${initialTrackerId ?? 'last'}:${sortedTrackers.length}`;

  return (
    <ModalShell open={open} onClose={onClose} title={title}>
      {!trackers ? (
        <p className="py-6 text-center text-sm text-muted">Loading trackers...</p>
      ) : sortedTrackers.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">No active trackers available.</p>
      ) : (
        <QuickAddFormBody
          key={formKey}
          sortedTrackers={sortedTrackers}
          initialTrackerId={initialTrackerId}
          editingEntry={editingEntry}
          onClose={onClose}
        />
      )}
    </ModalShell>
  );
}
