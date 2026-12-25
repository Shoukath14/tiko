import { Check, X } from 'lucide-react';
import type { EntryData } from '../core/schema';
import { Chip } from '../ui/Chip';
import type { KindFormProps, KindModule, KindRowProps } from './types';

function readDone(data: EntryData): boolean {
  return data.done !== false;
}

function CheckForm({ value, onChange }: KindFormProps) {
  const done = readDone(value);

  return (
    <div className="space-y-3">
      <span className="block text-xs font-medium text-muted">Status</span>
      <div className="flex gap-2">
        <Chip
          active={done}
          onClick={() => onChange({ ...value, done: true })}
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Done</span>
        </Chip>
        <Chip
          active={!done}
          onClick={() => onChange({ ...value, done: false })}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Missed / Not done</span>
        </Chip>
      </div>
    </div>
  );
}

function CheckRow({ entry }: KindRowProps) {
  const done = readDone(entry.data);

  return (
    <div className="flex items-center gap-2.5">
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-lg border ${
          done
            ? 'border-accent bg-accent/15 text-accent'
            : 'border-border bg-raised text-muted'
        }`}
      >
        {done ? (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </span>
      <span className="text-sm font-medium text-text">
        {done ? 'Done' : 'Not done'}
      </span>
    </div>
  );
}

export const checkKind: KindModule = {
  kind: 'check',
  label: 'Check',
  defaultData: () => ({ done: true }),
  Form: CheckForm,
  Row: CheckRow,
  getSearchText: (entry) => (readDone(entry.data) ? 'done' : 'not done missed'),
};
