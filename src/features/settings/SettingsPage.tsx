import { useState } from 'react';
import { Button } from '../../ui/Button';
import { SyncBadge } from '../../ui/SyncBadge';

type AccentPreset = 'mint' | 'blue' | 'violet' | 'amber';

const accents: { id: AccentPreset; label: string; color: string }[] = [
  { id: 'mint', label: 'Mint', color: '#5EE6A8' },
  { id: 'blue', label: 'Blue', color: '#6AA9FF' },
  { id: 'violet', label: 'Violet', color: '#B49BFF' },
  { id: 'amber', label: 'Amber', color: '#F5B84B' },
];

export function SettingsPage() {
  const [accent, setAccent] = useState<AccentPreset>(() => {
    const current = document.documentElement.getAttribute('data-accent');
    if (current === 'blue' || current === 'violet' || current === 'amber') {
      return current;
    }
    return 'mint';
  });

  const handleAccentChange = (preset: AccentPreset) => {
    setAccent(preset);
    document.documentElement.setAttribute('data-accent', preset);
  };

  return (
    <section aria-labelledby="settings-heading" className="space-y-6">
      <div>
        <h1 id="settings-heading" className="font-display text-2xl font-bold tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted">
          Preferences, sync status, backup, and account.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold">Sync status</h2>
            <p className="text-sm text-muted">Cloud sync arrives in Phase 3.</p>
          </div>
          <SyncBadge status="local" />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Accent colour</h2>
          <p className="text-sm text-muted">Preview theme presets (persisted in Phase 1).</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {accents.map((item) => (
            <Button
              key={item.id}
              variant={accent === item.id ? 'primary' : 'secondary'}
              onClick={() => handleAccentChange(item.id)}
              aria-pressed={accent === item.id}
            >
              <span
                className="h-3 w-3 rounded-full border border-black/20"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </Button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 space-y-2">
        <h2 className="font-display text-base font-semibold">Defaults</h2>
        <p className="text-sm text-muted">Currency: INR (₹) · Week starts: Monday</p>
      </div>
    </section>
  );
}
