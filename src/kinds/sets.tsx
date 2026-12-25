import { Plus, Trash2 } from 'lucide-react';
import type { EntryData } from '../core/schema';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { KindFormProps, KindModule, KindRowProps } from './types';

interface SetItem {
  reps: number;
  weight: number;
}

function readSets(data: EntryData): SetItem[] {
  if (!Array.isArray(data.sets)) return [{ reps: 10, weight: 0 }];
  return data.sets.map((s) => {
    const obj = s as Partial<SetItem>;
    return {
      reps: typeof obj.reps === 'number' ? obj.reps : 0,
      weight: typeof obj.weight === 'number' ? obj.weight : 0,
    };
  });
}

function SetsForm({ value, onChange }: KindFormProps) {
  const exercise = typeof value.exercise === 'string' ? value.exercise : '';
  const sets = readSets(value);

  const updateSet = (idx: number, patch: Partial<SetItem>) => {
    const next = sets.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...value, sets: next });
  };

  const addSet = () => {
    const last = sets[sets.length - 1] ?? { reps: 10, weight: 0 };
    onChange({ ...value, sets: [...sets, { ...last }] });
  };

  const removeSet = (idx: number) => {
    if (sets.length <= 1) return;
    onChange({ ...value, sets: sets.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-4">
      <Input
        label="Exercise"
        type="text"
        placeholder="e.g. Bench press"
        value={exercise}
        onChange={(e) => onChange({ ...value, exercise: e.target.value })}
        autoFocus
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted">Sets</span>
          <Button variant="ghost" onClick={addSet} className="min-h-8 px-2 text-xs">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add set</span>
          </Button>
        </div>

        <div className="space-y-2">
          {sets.map((set, idx) => (
            <div key={idx} className="grid grid-cols-12 items-end gap-2">
              <div className="col-span-5">
                <Input
                  label={idx === 0 ? 'Reps' : undefined}
                  aria-label={`Set ${idx + 1} reps`}
                  type="number"
                  min={1}
                  value={String(set.reps)}
                  onChange={(e) => updateSet(idx, { reps: Number(e.target.value || 0) })}
                />
              </div>
              <div className="col-span-5">
                <Input
                  label={idx === 0 ? 'Weight (kg)' : undefined}
                  aria-label={`Set ${idx + 1} weight`}
                  type="number"
                  min={0}
                  step="any"
                  value={String(set.weight)}
                  onChange={(e) => updateSet(idx, { weight: Number(e.target.value || 0) })}
                />
              </div>
              <div className="col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeSet(idx)}
                  disabled={sets.length <= 1}
                  aria-label={`Remove set ${idx + 1}`}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-raised hover:text-danger disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SetsRow({ entry }: KindRowProps) {
  const exercise = typeof entry.data.exercise === 'string' ? entry.data.exercise : 'Workout';
  const sets = readSets(entry.data);
  const volume = sets.reduce((sum, s) => sum + s.reps * s.weight, 0);

  return (
    <div className="space-y-0.5">
      <p className="text-sm font-medium text-text">{exercise}</p>
      <p className="text-xs text-muted tabular-nums">
        {sets.length} {sets.length === 1 ? 'set' : 'sets'} ·{' '}
        {sets.map((s) => `${s.reps}×${s.weight}kg`).join(', ')}
        {volume > 0 ? ` · ${volume}kg vol` : ''}
      </p>
    </div>
  );
}

export const setsKind: KindModule = {
  kind: 'sets',
  label: 'Sets & reps',
  defaultData: (): EntryData => ({
    exercise: '',
    sets: [{ reps: 10, weight: 0 }],
  }),
  validateData: (data) => {
    if (typeof data.exercise !== 'string' || data.exercise.trim().length === 0) {
      return 'Exercise name is required';
    }
    return null;
  },
  Form: SetsForm,
  Row: SetsRow,
  getSearchText: (entry) => (typeof entry.data.exercise === 'string' ? entry.data.exercise : ''),
};
