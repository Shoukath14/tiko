import type { EntryData, TrackerRecord } from '../core/schema';
import { Chip } from '../ui/Chip';
import { Input } from '../ui/Input';
import type { KindFormProps, KindModule, KindRowProps } from './types';

function getStatuses(tracker: TrackerRecord): string[] {
  const configured = tracker.config.statuses;
  if (Array.isArray(configured) && configured.every((s) => typeof s === 'string')) {
    return configured;
  }
  return ['todo', 'doing', 'done'];
}

function ListForm({ tracker, value, onChange }: KindFormProps) {
  const statuses = getStatuses(tracker);
  const title = typeof value.title === 'string' ? value.title : '';
  const status = typeof value.status === 'string' ? value.status : (statuses[0] ?? 'todo');
  const note = typeof value.note === 'string' ? value.note : '';

  return (
    <div className="space-y-4">
      <Input
        label="Title"
        type="text"
        placeholder="What is this item?"
        value={title}
        onChange={(e) => onChange({ ...value, title: e.target.value })}
        autoFocus
      />

      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-muted">Status</span>
        <div className="flex flex-wrap gap-1.5">
          {statuses.map((s) => (
            <Chip
              key={s}
              active={status === s}
              onClick={() => onChange({ ...value, status: s })}
            >
              <span className="capitalize">{s}</span>
            </Chip>
          ))}
        </div>
      </div>

      <label className="block space-y-1.5">
        <span className="block text-xs font-medium text-muted">Note (optional)</span>
        <textarea
          rows={2}
          value={note}
          onChange={(e) => onChange({ ...value, note: e.target.value })}
          placeholder="Add details..."
          className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-muted/60 focus:border-accent focus:outline-none"
        />
      </label>
    </div>
  );
}

function ListRow({ entry }: KindRowProps) {
  const title = typeof entry.data.title === 'string' ? entry.data.title : 'Untitled';
  const status = typeof entry.data.status === 'string' ? entry.data.status : 'todo';
  const note = typeof entry.data.note === 'string' ? entry.data.note : '';

  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-text">{title}</p>
        {note ? <p className="mt-0.5 line-clamp-2 text-xs text-muted">{note}</p> : null}
      </div>
      <span className="shrink-0 rounded-full border border-border bg-raised px-2.5 py-0.5 text-xs font-medium capitalize text-muted">
        {status}
      </span>
    </div>
  );
}

export const listKind: KindModule = {
  kind: 'list',
  label: 'List',
  defaultData: (tracker): EntryData => ({
    title: '',
    status: getStatuses(tracker)[0] ?? 'todo',
    note: '',
  }),
  validateData: (data) => {
    if (typeof data.title !== 'string' || data.title.trim().length === 0) {
      return 'Title is required';
    }
    return null;
  },
  Form: ListForm,
  Row: ListRow,
  getSearchText: (entry) => {
    const title = typeof entry.data.title === 'string' ? entry.data.title : '';
    const status = typeof entry.data.status === 'string' ? entry.data.status : '';
    const note = typeof entry.data.note === 'string' ? entry.data.note : '';
    return `${title} ${status} ${note}`.trim();
  },
};
