import type { EntryData } from '../core/schema';
import { Input } from '../ui/Input';
import type { KindFormProps, KindModule, KindRowProps } from './types';

function ProgressForm({ value, onChange }: KindFormProps) {
  const current = typeof value.current === 'number' ? value.current : 0;
  const total = typeof value.total === 'number' ? value.total : 100;

  return (
    <div className="grid grid-cols-2 gap-3">
      <Input
        label="Current"
        type="number"
        min={0}
        step="any"
        value={String(current)}
        onChange={(e) => onChange({ ...value, current: Number(e.target.value || 0) })}
        autoFocus
      />
      <Input
        label="Total"
        type="number"
        min={1}
        step="any"
        value={String(total)}
        onChange={(e) => onChange({ ...value, total: Number(e.target.value || 0) })}
      />
    </div>
  );
}

function ProgressRow({ entry }: KindRowProps) {
  const current = typeof entry.data.current === 'number' ? entry.data.current : 0;
  const total = typeof entry.data.total === 'number' && entry.data.total > 0 ? entry.data.total : 100;
  const pct = Math.min(100, Math.max(0, Math.round((current / total) * 100)));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs tabular-nums">
        <span className="font-medium text-text">
          {current} / {total}
        </span>
        <span className="text-muted">{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-raised">
        <div
          className="h-full rounded-full bg-accent transition-all duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export const progressKind: KindModule = {
  kind: 'progress',
  label: 'Progress',
  defaultData: (): EntryData => ({ current: 0, total: 100 }),
  validateData: (data) => {
    if (typeof data.total !== 'number' || data.total <= 0) {
      return 'Total must be greater than 0';
    }
    if (typeof data.current !== 'number' || data.current < 0) {
      return 'Current cannot be negative';
    }
    return null;
  },
  Form: ProgressForm,
  Row: ProgressRow,
  getSearchText: (entry) => `${entry.data.current ?? 0}/${entry.data.total ?? 100}`,
};
