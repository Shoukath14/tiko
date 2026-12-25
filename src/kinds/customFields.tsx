import { useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, ExternalLink, Image as ImageIcon, Star } from 'lucide-react';
import { formatPaiseToINR, parseINRToPaise } from '../core/calc/money';
import { db } from '../core/db';
import type { CustomFieldDef, EntryData } from '../core/schema';
import { compressImageToWebp } from '../core/sync/photos';
import { Chip } from '../ui/Chip';
import { Input } from '../ui/Input';

export type PendingPhotoMap = Record<string, Blob>;

function readCustomMap(data: EntryData): Record<string, unknown> {
  const raw = data.custom;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw;
  }
  return {};
}

function safeHref(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface PhotoPreviewProps {
  blobId?: string;
  pendingBlob?: Blob;
}

function PhotoPreview({ blobId, pendingBlob }: PhotoPreviewProps) {
  const storedBlob = useLiveQuery(
    () => (blobId ? db.blobs.get(blobId) : undefined),
    [blobId],
  );
  const activeBlob = pendingBlob ?? storedBlob?.blob;
  const url = useMemo(() => (activeBlob ? URL.createObjectURL(activeBlob) : null), [activeBlob]);

  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  if (!url) return null;
  return (
    <img
      src={url}
      alt="Attached"
      className="h-20 w-20 rounded-xl border border-border object-cover"
    />
  );
}

interface CustomFieldsFormProps {
  fields: CustomFieldDef[];
  value: EntryData;
  onChange: (next: EntryData) => void;
  pendingPhotos: PendingPhotoMap;
  onPendingPhoto: (fieldId: string, blob: Blob) => void;
}

export function CustomFieldsForm({
  fields,
  value,
  onChange,
  pendingPhotos,
  onPendingPhoto,
}: CustomFieldsFormProps) {
  const visibleFields = fields.filter((f) => !f.hidden);
  if (visibleFields.length === 0) return null;

  const custom = readCustomMap(value);
  const setField = (fieldId: string, nextVal: unknown) => {
    onChange({
      ...value,
      custom: {
        ...custom,
        [fieldId]: nextVal,
      },
    });
  };

  return (
    <div className="space-y-4 border-t border-border pt-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">Custom fields</p>
      {visibleFields.map((field) => {
        const current = custom[field.id];

        if (field.type === 'text' || field.type === 'link') {
          return (
            <Input
              key={field.id}
              label={field.name}
              type={field.type === 'link' ? 'url' : 'text'}
              placeholder={field.type === 'link' ? 'https://...' : ''}
              value={typeof current === 'string' ? current : ''}
              onChange={(e) => setField(field.id, e.target.value)}
            />
          );
        }

        if (field.type === 'long_text') {
          return (
            <label key={field.id} className="block space-y-1.5">
              <span className="block text-xs font-medium text-muted">{field.name}</span>
              <textarea
                rows={2}
                value={typeof current === 'string' ? current : ''}
                onChange={(e) => setField(field.id, e.target.value)}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text focus:border-accent focus:outline-none"
              />
            </label>
          );
        }

        if (field.type === 'number') {
          return (
            <Input
              key={field.id}
              label={field.unit ? `${field.name} (${field.unit})` : field.name}
              type="number"
              step="any"
              value={typeof current === 'number' ? String(current) : ''}
              onChange={(e) =>
                setField(field.id, e.target.value === '' ? undefined : Number(e.target.value))
              }
            />
          );
        }

        if (field.type === 'money') {
          const paise = typeof current === 'number' ? current : undefined;
          return (
            <Input
              key={field.id}
              label={`${field.name} (₹)`}
              type="text"
              inputMode="decimal"
              defaultValue={paise !== undefined ? String(paise / 100) : ''}
              onChange={(e) => {
                const parsed = parseINRToPaise(e.target.value);
                setField(field.id, parsed ?? undefined);
              }}
            />
          );
        }

        if (field.type === 'date' || field.type === 'time') {
          return (
            <Input
              key={field.id}
              label={field.name}
              type={field.type}
              value={typeof current === 'string' ? current : ''}
              onChange={(e) => setField(field.id, e.target.value)}
            />
          );
        }

        if (field.type === 'checkbox') {
          const checked = current === true;
          return (
            <div key={field.id} className="space-y-1.5">
              <Chip active={checked} onClick={() => setField(field.id, !checked)}>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{field.name}</span>
              </Chip>
            </div>
          );
        }

        if (field.type === 'choice') {
          const options = field.options ?? [];
          return (
            <div key={field.id} className="space-y-1.5">
              <span className="block text-xs font-medium text-muted">{field.name}</span>
              <div className="flex flex-wrap gap-1.5">
                {options.map((opt) => (
                  <Chip
                    key={opt}
                    active={current === opt}
                    onClick={() => setField(field.id, opt)}
                  >
                    {opt}
                  </Chip>
                ))}
              </div>
            </div>
          );
        }

        if (field.type === 'rating') {
          const val = typeof current === 'number' ? current : 0;
          return (
            <div key={field.id} className="space-y-1.5">
              <span className="block text-xs font-medium text-muted">{field.name}</span>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Chip key={n} active={val === n} onClick={() => setField(field.id, n)}>
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{n}</span>
                  </Chip>
                ))}
              </div>
            </div>
          );
        }

        if (field.type === 'image') {
          const existingBlobId = typeof current === 'string' ? current : undefined;
          const pending = pendingPhotos[field.id];
          return (
            <div key={field.id} className="space-y-2">
              <span className="block text-xs font-medium text-muted">{field.name}</span>
              <div className="flex items-center gap-3">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-raised px-3 text-xs font-medium text-text hover:bg-surface">
                  <ImageIcon className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>{existingBlobId || pending ? 'Replace photo' : 'Choose photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      void compressImageToWebp(file).then((blob) => {
                        onPendingPhoto(field.id, blob);
                      });
                    }}
                  />
                </label>
                <PhotoPreview blobId={existingBlobId} pendingBlob={pending} />
              </div>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}

export function CustomFieldsSummary({
  fields,
  data,
}: {
  fields: CustomFieldDef[];
  data: EntryData;
}) {
  const custom = readCustomMap(data);
  const visible = fields.filter((f) => !f.hidden && custom[f.id] !== undefined && custom[f.id] !== '');
  if (visible.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {visible.map((field) => {
        const val = custom[field.id];
        if (field.type === 'image' && typeof val === 'string') {
          return <PhotoPreview key={field.id} blobId={val} />;
        }
        if (field.type === 'link' && typeof val === 'string') {
          const href = safeHref(val);
          if (!href) return null;
          return (
            <a
              key={field.id}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-bg px-2.5 py-0.5 text-xs text-accent no-underline hover:underline"
            >
              <span>{field.name}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          );
        }
        let display = String(val);
        if (field.type === 'money' && typeof val === 'number') {
          display = formatPaiseToINR(val);
        } else if (field.type === 'checkbox') {
          display = val === true ? 'Yes' : 'No';
        } else if (field.type === 'rating') {
          display = `${val}/5`;
        } else if (field.type === 'number' && field.unit) {
          display = `${val} ${field.unit}`;
        }

        return (
          <span
            key={field.id}
            className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-xs text-muted"
          >
            <span className="font-medium text-text">{field.name}:</span> {display}
          </span>
        );
      })}
    </div>
  );
}
