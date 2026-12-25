import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Plus } from 'lucide-react';
import { createTracker, updateTracker } from '../../core/actions';
import { ALL_KIND_MODULES } from '../../kinds/registry';
import type {
  CustomFieldDef,
  CustomFieldType,
  TrackerKind,
  TrackerRecord,
} from '../../core/schema';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { ModalShell } from '../../ui/ModalShell';
import { Select } from '../../ui/Select';
import { useToast } from '../../ui/Toast';

const FIELD_TYPES: { value: CustomFieldType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'long_text', label: 'Long text' },
  { value: 'number', label: 'Number' },
  { value: 'money', label: 'Money (₹)' },
  { value: 'date', label: 'Date' },
  { value: 'time', label: 'Time' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'choice', label: 'Choice' },
  { value: 'rating', label: 'Rating (1–5)' },
  { value: 'link', label: 'Link' },
  { value: 'image', label: 'Image (1 photo)' },
];

interface TrackerBuilderModalProps {
  open: boolean;
  onClose: () => void;
  categoryId: string;
  tracker?: TrackerRecord;
  hasEntries?: boolean;
}

function TrackerBuilderBody({
  categoryId,
  tracker,
  hasEntries = false,
  onClose,
}: Omit<TrackerBuilderModalProps, 'open'>) {
  const { showToast } = useToast();
  const [name, setName] = useState(tracker?.name ?? '');
  const [kind, setKind] = useState<TrackerKind>(tracker?.kind ?? 'list');
  const [fields, setFields] = useState<CustomFieldDef[]>(tracker?.fields ?? []);

  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomFieldType>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [error, setError] = useState<string | null>(null);

  const existingIds = new Set(tracker?.fields.map((f) => f.id) ?? []);

  const addField = () => {
    const trimmed = newFieldName.trim();
    if (!trimmed) return;
    const options =
      newFieldType === 'choice'
        ? newFieldOptions
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    const field: CustomFieldDef = {
      id: `f_${crypto.randomUUID().slice(0, 8)}`,
      name: trimmed,
      type: newFieldType,
      ...(options && options.length > 0 ? { options } : {}),
    };
    setFields((prev) => [...prev, field]);
    setNewFieldName('');
    setNewFieldOptions('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Tracker name is required');
      return;
    }

    try {
      if (tracker) {
        await updateTracker(tracker.id, { name: trimmed, fields });
        showToast({ message: `Updated tracker "${trimmed}"` });
      } else {
        await createTracker({
          category_id: categoryId,
          name: trimmed,
          kind,
          fields,
        });
        showToast({ message: `Created tracker "${trimmed}"` });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save tracker');
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 max-h-[75dvh] overflow-y-auto pr-1">
      <Input
        label="Tracker name"
        placeholder="e.g. Reading log, Coffee spend"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
      />

      {!tracker ? (
        <Select
          label="Type"
          value={kind}
          onChange={(e) => setKind(e.target.value as TrackerKind)}
        >
          {ALL_KIND_MODULES.map((m) => (
            <option key={m.kind} value={m.kind}>
              {m.label}
            </option>
          ))}
        </Select>
      ) : null}

      <div className="space-y-2 border-t border-border pt-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Custom fields</p>

        {fields.map((f, idx) => {
          const lockedType = hasEntries && existingIds.has(f.id);
          return (
            <div
              key={f.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-bg px-3 py-2"
            >
              <div className="flex-1 space-y-1">
                <input
                  type="text"
                  aria-label={`Field name ${f.name}`}
                  value={f.name}
                  onChange={(e) =>
                    setFields((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                    )
                  }
                  className="w-full rounded-lg border border-border bg-surface px-2 py-1 text-sm text-text focus:border-accent focus:outline-none"
                />
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span>{f.type}</span>
                  {lockedType ? <span>(type locked)</span> : null}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFields((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, hidden: !item.hidden } : item)),
                  )
                }
                aria-label={f.hidden ? `Show field ${f.name}` : `Hide field ${f.name}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-text cursor-pointer"
              >
                {f.hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          );
        })}

        <div className="rounded-xl border border-dashed border-border p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Input
              aria-label="Custom field name"
              placeholder="Field name..."
              value={newFieldName}
              onChange={(e) => setNewFieldName(e.target.value)}
            />
            <Select
              aria-label="Custom field type"
              value={newFieldType}
              onChange={(e) => setNewFieldType(e.target.value as CustomFieldType)}
            >
              {FIELD_TYPES.map((ft) => (
                <option key={ft.value} value={ft.value}>
                  {ft.label}
                </option>
              ))}
            </Select>
          </div>

          {newFieldType === 'choice' ? (
            <Input
              aria-label="Choice options"
              placeholder="Options (comma-separated, e.g. Easy, Medium, Hard)"
              value={newFieldOptions}
              onChange={(e) => setNewFieldOptions(e.target.value)}
            />
          ) : null}

          <Button
            variant="secondary"
            onClick={addField}
            disabled={!newFieldName.trim()}
            className="w-full"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add field</span>
          </Button>
        </div>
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
        <Button type="submit">{tracker ? 'Save tracker' : 'Create tracker'}</Button>
      </div>
    </form>
  );
}

export function TrackerBuilderModal({
  open,
  onClose,
  categoryId,
  tracker,
  hasEntries,
}: TrackerBuilderModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={tracker ? `Customize ${tracker.name}` : 'New Tracker'}
    >
      <TrackerBuilderBody
        key={`${tracker?.id ?? 'new'}:${categoryId}:${open}`}
        categoryId={categoryId}
        tracker={tracker}
        hasEntries={hasEntries}
        onClose={onClose}
      />
    </ModalShell>
  );
}
