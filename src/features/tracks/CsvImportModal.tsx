import { useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { createTopic } from '../../core/actions';
import { parseTopicsCsv } from '../../core/calc/csvTopics';
import type { TopicRecord } from '../../core/schema';
import { Button } from '../../ui/Button';
import { ModalShell } from '../../ui/ModalShell';
import { useToast } from '../../ui/Toast';

interface CsvImportModalProps {
  open: boolean;
  onClose: () => void;
  trackId: string;
  existingTopics: TopicRecord[];
}

export function CsvImportModal({
  open,
  onClose,
  trackId,
  existingTopics,
}: CsvImportModalProps) {
  const { showToast } = useToast();
  const [csvText, setCsvText] = useState('');
  const [importing, setImporting] = useState(false);

  const parsed = useMemo(() => parseTopicsCsv(csvText), [csvText]);

  const handleFile = async (file: File) => {
    const text = await file.text();
    setCsvText(text);
  };

  const handleImport = async () => {
    if (parsed.rows.length === 0) return;
    setImporting(true);
    try {
      const parentMap = new Map<string, string>();
      for (const t of existingTopics) {
        if (t.parent_id === null) {
          parentMap.set(t.name.toLowerCase(), t.id);
        }
      }

      let sortIdx = existingTopics.length;
      let createdCount = 0;

      for (const row of parsed.rows) {
        const key = row.topic.toLowerCase();
        let parentId = parentMap.get(key);

        if (!parentId) {
          const parent = await createTopic({
            track_id: trackId,
            parent_id: null,
            name: row.topic,
            target_date: row.subtopic ? null : row.target_date,
            est_hours: row.subtopic ? null : row.est_hours,
            sort: sortIdx++,
          });
          parentId = parent.id;
          parentMap.set(key, parentId);
          createdCount += 1;
        }

        if (row.subtopic) {
          await createTopic({
            track_id: trackId,
            parent_id: parentId,
            name: row.subtopic,
            target_date: row.target_date,
            est_hours: row.est_hours,
            sort: sortIdx++,
          });
          createdCount += 1;
        }
      }

      setCsvText('');
      onClose();
      showToast({ message: `Imported ${createdCount} topics` });
    } finally {
      setImporting(false);
    }
  };

  return (
    <ModalShell open={open} onClose={onClose} title="Import Topics CSV">
      <div className="space-y-4">
        <p className="text-xs text-muted">
          Format: <code>topic,subtopic,target_date,hours</code> (dates as{' '}
          <code>YYYY-MM-DD</code>).
        </p>

        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-raised px-3 text-xs font-medium text-text hover:bg-bg">
          <Upload className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Choose .csv file</span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
        </label>

        <textarea
          rows={5}
          aria-label="CSV input"
          placeholder={'topic,subtopic,target_date,hours\nTrees,Binary Search Tree,2026-12-30,3\nGraphs,,2027-01-05,6'}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="w-full rounded-xl border border-border bg-bg p-3 font-mono text-xs text-text placeholder:text-muted/60 focus:border-accent focus:outline-none"
        />

        {parsed.errors.length > 0 ? (
          <div className="max-h-28 overflow-y-auto rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger space-y-1">
            {parsed.errors.map((err, i) => (
              <p key={i}>
                Line {err.line}: {err.message}
              </p>
            ))}
          </div>
        ) : null}

        {parsed.rows.length > 0 ? (
          <div className="max-h-36 overflow-y-auto rounded-xl border border-border bg-bg p-3 text-xs">
            <p className="mb-2 font-medium text-accent">
              Preview: {parsed.rows.length} valid {parsed.rows.length === 1 ? 'row' : 'rows'}
            </p>
            <div className="space-y-1 text-muted">
              {parsed.rows.slice(0, 10).map((r) => (
                <p key={r.line} className="truncate">
                  {r.topic}
                  {r.subtopic ? ` → ${r.subtopic}` : ''}
                  {r.target_date ? ` (${r.target_date})` : ''}
                  {r.est_hours !== null ? ` · ${r.est_hours}h` : ''}
                </p>
              ))}
              {parsed.rows.length > 10 ? (
                <p className="text-muted/70">...and {parsed.rows.length - 10} more</p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={importing}>
            Cancel
          </Button>
          <Button
            onClick={() => void handleImport()}
            disabled={importing || parsed.rows.length === 0}
          >
            {importing ? 'Importing...' : 'Import'}
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}
