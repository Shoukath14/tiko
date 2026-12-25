import type { EntryData, TrackerRecord } from '../core/schema';
import { Input } from '../ui/Input';
import type { KindFormProps, KindModule, KindRowProps } from './types';

function defaultUnit(tracker: TrackerRecord): string {
  return typeof tracker.config.unit === 'string' ? tracker.config.unit : '';
}

function NumberForm({ value, onChange }: KindFormProps) {
  const numStr = typeof value.value === 'number' && Number.isFinite(value.value) ? String(value.value) : '';
  const unit = typeof value.unit === 'string' ? value.unit : '';

  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="col-span-2">
        <Input
          label="Value"
          type="number"
          step="any"
          placeholder="0"
          value={numStr}
          onChange={(e) => {
            const raw = e.target.value;
            onChange({
              ...value,
              value: raw === '' ? undefined : Number(raw),
            });
          }}
          autoFocus
        />
      </div>
      <Input
        label="Unit"
        type="text"
        placeholder="e.g. L, kg"
        value={unit}
        onChange={(e) => onChange({ ...value, unit: e.target.value })}
      />
    </div>
  );
}

function NumberRow({ entry }: KindRowProps) {
  const val = typeof entry.data.value === 'number' ? entry.data.value : 0;
  const unit = typeof entry.data.unit === 'string' ? entry.data.unit : '';

  return (
    <div className="flex items-baseline gap-1.5">
      <span className="font-display text-lg font-semibold tabular-nums text-text">{val}</span>
      {unit ? <span className="text-xs text-muted">{unit}</span> : null}
    </div>
  );
}

export const numberKind: KindModule = {
  kind: 'number',
  label: 'Number',
  defaultData: (tracker): EntryData => ({
    value: undefined,
    unit: defaultUnit(tracker),
  }),
  validateData: (data) => {
    if (typeof data.value !== 'number' || !Number.isFinite(data.value)) {
      return 'Enter a valid number';
    }
    return null;
  },
  Form: NumberForm,
  Row: NumberRow,
  getSearchText: (entry) => {
    const val = typeof entry.data.value === 'number' ? String(entry.data.value) : '';
    const unit = typeof entry.data.unit === 'string' ? entry.data.unit : '';
    return `${val} ${unit}`.trim();
  },
};
