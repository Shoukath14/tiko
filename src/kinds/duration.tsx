import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { EntryData } from '../core/schema';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { KindFormProps, KindModule, KindRowProps } from './types';

function formatMinutes(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function DurationForm({ value, onChange }: KindFormProps) {
  const minutes = typeof value.minutes === 'number' ? value.minutes : 0;
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const applyTimer = () => {
    setRunning(false);
    const mins = Math.max(1, Math.round(elapsedSec / 60));
    onChange({ ...value, minutes: mins });
  };

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div className="space-y-4">
      <Input
        label="Duration (minutes)"
        type="number"
        min={1}
        placeholder="e.g. 45"
        value={minutes > 0 ? String(minutes) : ''}
        onChange={(e) => {
          const raw = e.target.value;
          onChange({
            ...value,
            minutes: raw === '' ? 0 : Number(raw),
          });
        }}
        autoFocus
      />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-bg p-3">
        <div>
          <p className="text-xs text-muted">Timer</p>
          <p className="font-display text-lg font-semibold tabular-nums text-text">
            {mm}:{ss}
          </p>
        </div>
        <div className="flex gap-1.5">
          <Button
            variant="secondary"
            onClick={() => setRunning((r) => !r)}
            aria-label={running ? 'Pause timer' : 'Start timer'}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setRunning(false);
              setElapsedSec(0);
            }}
            aria-label="Reset timer"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          {elapsedSec > 0 ? (
            <Button variant="primary" onClick={applyTimer}>
              Use
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function DurationRow({ entry }: KindRowProps) {
  const mins = typeof entry.data.minutes === 'number' ? entry.data.minutes : 0;
  return (
    <span className="font-display text-base font-semibold tabular-nums text-text">
      {formatMinutes(mins)}
    </span>
  );
}

export const durationKind: KindModule = {
  kind: 'duration',
  label: 'Duration',
  defaultData: (): EntryData => ({ minutes: 0 }),
  validateData: (data) => {
    if (typeof data.minutes !== 'number' || !Number.isFinite(data.minutes) || data.minutes <= 0) {
      return 'Enter minutes greater than 0';
    }
    return null;
  },
  Form: DurationForm,
  Row: DurationRow,
  getSearchText: (entry) =>
    typeof entry.data.minutes === 'number' ? `${entry.data.minutes}m ${formatMinutes(entry.data.minutes)}` : '',
};
