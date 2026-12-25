import type { EntryData } from '../core/schema';
import { Chip } from '../ui/Chip';
import type { KindFormProps, KindModule, KindRowProps } from './types';

const SCALE_VALUES = [1, 2, 3, 4, 5] as const;

function ScaleForm({ value, onChange }: KindFormProps) {
  const current = typeof value.value === 'number' ? value.value : 3;

  return (
    <div className="space-y-2">
      <span className="block text-xs font-medium text-muted">Rating (1 – 5)</span>
      <div className="flex gap-2">
        {SCALE_VALUES.map((n) => (
          <Chip
            key={n}
            active={current === n}
            onClick={() => onChange({ ...value, value: n })}
            className="min-w-11 justify-center tabular-nums"
          >
            {n}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function ScaleRow({ entry }: KindRowProps) {
  const val = typeof entry.data.value === 'number' ? entry.data.value : 0;

  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1" aria-hidden="true">
        {SCALE_VALUES.map((n) => (
          <span
            key={n}
            className={`h-2.5 w-2.5 rounded-full ${
              n <= val ? 'bg-accent' : 'bg-raised border border-border'
            }`}
          />
        ))}
      </div>
      <span className="font-display text-sm font-semibold tabular-nums text-text">
        {val}/5
      </span>
    </div>
  );
}

export const scaleKind: KindModule = {
  kind: 'scale',
  label: 'Scale (1–5)',
  defaultData: (): EntryData => ({ value: 3 }),
  validateData: (data) => {
    if (typeof data.value !== 'number' || data.value < 1 || data.value > 5) {
      return 'Pick a rating from 1 to 5';
    }
    return null;
  },
  Form: ScaleForm,
  Row: ScaleRow,
  getSearchText: (entry) => (typeof entry.data.value === 'number' ? `${entry.data.value}/5` : ''),
};
