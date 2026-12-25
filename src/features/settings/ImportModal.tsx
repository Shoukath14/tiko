import { useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { applyJsonImport, previewJsonImport } from '../../core/actions/backup';
import { Button } from '../../ui/Button';
import { ModalShell } from '../../ui/ModalShell';
import { useToast } from '../../ui/Toast';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
}

export function ImportModal({ open, onClose }: ImportModalProps) {
  const { showToast } = useToast();
  const [rawText, setRawText] = useState('');
  const [importing, setImporting] = useState(false);

  const preview = useMemo(() => {
    if (!rawText.trim()) return null;
    return previewJsonImport(rawText);
  }, [rawText]);

  const handleFile = async (file: File) => {
    const text = await file.text();
    setRawText(text);
  };

  const handleImport = async () => {
    if (!preview || !preview.valid) return;
    setImporting(true);
    try {
      const merged = await applyJsonImport(preview.payload);
      setRawText('');
      onClose();
      showToast({ message: `Imported ${merged} records` });
    } finally {
      setImporting(false);
    }
  };

  return (
    <ModalShell open={open} onClose={onClose} title="Import JSON Backup">
      <div className="space-y-4">
        <p className="text-xs text-muted">
          Imports merge by ID and keep newer edits. Photos are not included in v1 exports.
        </p>

        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-raised px-3 text-xs font-medium text-text hover:bg-bg">
          <Upload className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Choose .json backup</span>
          <input
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
        </label>

        {preview && !preview.valid ? (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
            {preview.error}
          </p>
        ) : null}

        {preview && preview.valid ? (
          <div className="rounded-xl border border-border bg-bg p-3 text-xs space-y-1 text-muted tabular-nums">
            <p className="font-semibold text-accent">Ready to merge:</p>
            <p>
              {preview.counts.categories} categories · {preview.counts.trackers} trackers ·{' '}
              {preview.counts.entries} entries
            </p>
            <p>
              {preview.counts.tracks} tracks · {preview.counts.topics} topics ·{' '}
              {preview.counts.goals} goals · {preview.counts.reminders} reminders
            </p>
          </div>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={importing}>
            Cancel
          </Button>
          <Button
            onClick={() => void handleImport()}
            disabled={importing || !preview || !preview.valid}
          >
            {importing ? 'Importing...' : 'Merge import'}
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}
