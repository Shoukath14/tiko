import { useState, type FormEvent } from 'react';
import { createGoal, updateGoal } from '../../core/actions';
import type { GoalRecord, TrackerRecord, TrackRecord } from '../../core/schema';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Input } from '../../ui/Input';
import { ModalShell } from '../../ui/ModalShell';
import { Select } from '../../ui/Select';
import { useToast } from '../../ui/Toast';

interface GoalModalProps {
  open: boolean;
  onClose: () => void;
  trackers: TrackerRecord[];
  tracks: TrackRecord[];
  goal?: GoalRecord;
}

function GoalModalBody({
  trackers,
  tracks,
  goal,
  onClose,
}: Omit<GoalModalProps, 'open'>) {
  const { showToast } = useToast();
  const [name, setName] = useState(goal?.name ?? '');
  const [trackerIds, setTrackerIds] = useState<string[]>(
    () => goal?.tracker_ids ?? (trackers[0] ? [trackers[0].id] : []),
  );
  const [trackId, setTrackId] = useState<string>(goal?.track_id ?? '');
  const [period, setPeriod] = useState<GoalRecord['period']>(goal?.period ?? 'week');
  const [metric, setMetric] = useState<GoalRecord['metric']>(goal?.metric ?? 'days_met');
  const [field, setField] = useState<string>(goal?.field ?? 'minutes');
  const [targetText, setTargetText] = useState<string>(goal ? String(goal.target) : '5');
  const [error, setError] = useState<string | null>(null);

  const toggleTracker = (id: string) => {
    setTrackerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const target = Number(targetText);
    if (!trimmed) {
      setError('Goal name is required');
      return;
    }
    if (trackerIds.length === 0) {
      setError('Select at least one tracker');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setError('Target must be a positive number');
      return;
    }

    try {
      const payload = {
        name: trimmed,
        tracker_ids: trackerIds,
        track_id: trackId || null,
        period,
        metric,
        field: metric === 'sum' ? field.trim() || 'value' : null,
        target,
        active: true,
      };
      if (goal) {
        await updateGoal(goal.id, payload);
        showToast({ message: `Updated goal "${trimmed}"` });
      } else {
        await createGoal(payload);
        showToast({ message: `Created goal "${trimmed}"` });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save goal');
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 max-h-[75dvh] overflow-y-auto pr-1">
      <Input
        label="Goal name"
        placeholder="e.g. Workout 4 days/week"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
      />

      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-muted">Trackers</span>
        <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-border bg-bg p-2">
          {trackers.map((t) => (
            <Chip
              key={t.id}
              active={trackerIds.includes(t.id)}
              onClick={() => toggleTracker(t.id)}
            >
              {t.name}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as GoalRecord['period'])}
        >
          <option value="day">Day</option>
          <option value="week">Week</option>
          <option value="month">Month</option>
          <option value="year">Year</option>
        </Select>

        <Select
          label="Metric"
          value={metric}
          onChange={(e) => setMetric(e.target.value as GoalRecord['metric'])}
        >
          <option value="days_met">Days met</option>
          <option value="count">Entry count</option>
          <option value="sum">Sum of field</option>
        </Select>
      </div>

      {metric === 'sum' ? (
        <Input
          label="Field key (e.g. minutes, value, amount_paise)"
          value={field}
          onChange={(e) => setField(e.target.value)}
        />
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Target"
          type="number"
          step="any"
          min={1}
          value={targetText}
          onChange={(e) => setTargetText(e.target.value)}
        />

        {tracks.length > 0 ? (
          <Select
            label="Track (optional)"
            value={trackId}
            onChange={(e) => setTrackId(e.target.value)}
          >
            <option value="">All tracks</option>
            {tracks.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.name}
              </option>
            ))}
          </Select>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">{goal ? 'Save goal' : 'Create goal'}</Button>
      </div>
    </form>
  );
}

export function GoalModal({ open, onClose, trackers, tracks, goal }: GoalModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={goal ? `Edit ${goal.name}` : 'New Goal'}
    >
      <GoalModalBody
        key={`${goal?.id ?? 'new'}:${open}`}
        trackers={trackers}
        tracks={tracks}
        goal={goal}
        onClose={onClose}
      />
    </ModalShell>
  );
}
