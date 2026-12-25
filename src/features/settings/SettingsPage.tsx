import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, LogIn, LogOut, RefreshCw, Trash2, Upload } from 'lucide-react';
import { updateSettings } from '../../core/actions';
import {
  deleteAllMyData,
  exportAllJson,
  exportTrackerCsv,
} from '../../core/actions/backup';
import { todayLocalDate } from '../../core/calc/dates';
import { db } from '../../core/db';
import type { AccentPreset, WeekStart } from '../../core/schema';
import { useAuth } from '../../core/sync/auth';
import { getSupabaseClient } from '../../core/sync/supabase';
import { useSync } from '../../core/sync/useSync';
import { Button } from '../../ui/Button';
import { Select } from '../../ui/Select';
import { SyncBadge } from '../../ui/SyncBadge';
import { useToast } from '../../ui/Toast';
import { RemindersSection } from '../reminders/RemindersSection';
import { ImportModal } from './ImportModal';

const accents: { id: AccentPreset; label: string; color: string }[] = [
  { id: 'mint', label: 'Mint', color: '#5EE6A8' },
  { id: 'blue', label: 'Blue', color: '#6AA9FF' },
  { id: 'violet', label: 'Violet', color: '#B49BFF' },
  { id: 'amber', label: 'Amber', color: '#F5B84B' },
];

const weekStarts: { id: WeekStart; label: string }[] = [
  { id: 'monday', label: 'Monday' },
  { id: 'sunday', label: 'Sunday' },
  { id: 'saturday', label: 'Saturday' },
];

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function SettingsPage() {
  const { user, configured, loading, signInWithGoogle, signOut } = useAuth();
  const { status, pendingCount, lastError, lastSyncedAt, syncNow } = useSync();
  const { showToast } = useToast();

  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [csvTrackerId, setCsvTrackerId] = useState('');
  const [busy, setBusy] = useState(false);

  const settings = useLiveQuery(
    () => db.settings.filter((s) => s.deleted_at === null).first(),
    [],
  );
  const trackers = useLiveQuery(
    () => db.trackers.filter((t) => t.deleted_at === null).toArray(),
    [],
  );

  const sortedTrackers = [...(trackers ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  const selectedCsvTrackerId = csvTrackerId || sortedTrackers[0]?.id || '';

  const accent: AccentPreset = settings?.accent ?? 'mint';
  const weekStart: WeekStart = settings?.week_start ?? 'monday';

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent);
  }, [accent]);

  const handleAccentChange = async (preset: AccentPreset) => {
    document.documentElement.setAttribute('data-accent', preset);
    await updateSettings({ accent: preset });
  };

  const handleWeekStartChange = async (next: WeekStart) => {
    await updateSettings({ week_start: next });
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Failed to start Google sign-in',
      });
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (pendingCount > 0 && !confirmSignOut) {
      setConfirmSignOut(true);
      return;
    }
    setBusy(true);
    try {
      await signOut();
      setConfirmSignOut(false);
      showToast({ message: 'Signed out and cleared local device data' });
    } finally {
      setBusy(false);
    }
  };

  const handleExportJson = async () => {
    const payload = await exportAllJson(db);
    downloadTextFile(
      `tiko-backup-${todayLocalDate()}.json`,
      JSON.stringify(payload, null, 2),
      'application/json',
    );
    showToast({ message: 'Exported JSON backup' });
  };

  const handleExportCsv = async () => {
    const tracker = sortedTrackers.find((t) => t.id === selectedCsvTrackerId);
    if (!tracker) return;
    const entries = await db.entries.where('tracker_id').equals(tracker.id).toArray();
    const csv = exportTrackerCsv(tracker, entries);
    const safeName = tracker.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`${safeName}-${todayLocalDate()}.csv`, csv, 'text/csv');
    showToast({ message: `Exported ${tracker.name} CSV` });
  };

  const handleDeleteAllData = async () => {
    setBusy(true);
    try {
      await deleteAllMyData({
        database: db,
        supabase: getSupabaseClient(),
        userId: user?.id ?? null,
      });
      setConfirmDeleteAll(false);
      showToast({ message: 'All data deleted from this device' });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Failed to delete data',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="settings-heading" className="space-y-6">
      <div>
        <h1 id="settings-heading" className="font-display text-2xl font-bold tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted">
          Account, sync status, preferences, backup, and data controls.
        </p>
      </div>

      {/* Account & Sync */}
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Account &amp; Sync</h2>
            <p className="text-sm text-muted">
              {user
                ? `Signed in as ${user.email ?? 'Google user'}`
                : configured
                  ? 'Sign in with Google to sync across devices.'
                  : 'Running in local-only mode (Supabase env vars not set).'}
            </p>
          </div>
          <SyncBadge status={status} pendingCount={pendingCount} />
        </div>

        {lastError ? (
          <p role="alert" className="text-xs font-medium text-danger">
            {lastError}
          </p>
        ) : null}

        {lastSyncedAt ? (
          <p className="text-xs text-muted tabular-nums">
            Last synced: {new Date(lastSyncedAt).toLocaleTimeString()}
          </p>
        ) : null}

        {confirmSignOut ? (
          <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-text space-y-2">
            <p>
              You have {pendingCount} unsynced {pendingCount === 1 ? 'change' : 'changes'}. Signing
              out will clear local data on this device.
            </p>
            <div className="flex gap-2">
              <Button variant="danger" onClick={() => void handleSignOut()} disabled={busy}>
                Sign out anyway
              </Button>
              <Button variant="secondary" onClick={() => setConfirmSignOut(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {!user ? (
            <Button
              onClick={() => void handleGoogleSignIn()}
              disabled={!configured || loading || busy}
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Continue with Google</span>
            </Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => void syncNow()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Sync now</span>
              </Button>
              <Button variant="ghost" onClick={() => void handleSignOut()} disabled={busy}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Accent Colour */}
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Accent colour</h2>
          <p className="text-sm text-muted">Choose your accent preset.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {accents.map((item) => (
            <Button
              key={item.id}
              variant={accent === item.id ? 'primary' : 'secondary'}
              onClick={() => void handleAccentChange(item.id)}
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

      {/* Week Start & Defaults */}
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Week starts on</h2>
          <p className="text-sm text-muted">Used for weekly goals and reviews.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {weekStarts.map((item) => (
            <Button
              key={item.id}
              variant={weekStart === item.id ? 'primary' : 'secondary'}
              onClick={() => void handleWeekStartChange(item.id)}
              aria-pressed={weekStart === item.id}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted">Currency: INR (₹)</p>
      </div>

      {/* Reminders & Push */}
      <RemindersSection />

      {/* Backup & Restore */}
      <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Backup &amp; Export</h2>
          <p className="text-sm text-muted">
            Export all data as JSON, export a tracker as CSV, or restore from a backup. Photos are
            not included in v1 exports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void handleExportJson()}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export JSON</span>
          </Button>
          <Button variant="secondary" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Import JSON</span>
          </Button>
        </div>

        {sortedTrackers.length > 0 ? (
          <div className="flex flex-wrap items-end gap-2 border-t border-border pt-4">
            <div className="min-w-48 flex-1 sm:max-w-xs">
              <Select
                label="Export tracker CSV"
                value={selectedCsvTrackerId}
                onChange={(e) => setCsvTrackerId(e.target.value)}
              >
                {sortedTrackers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
            <Button variant="secondary" onClick={() => void handleExportCsv()}>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
          </div>
        ) : null}
      </div>

      {/* Danger Zone */}
      <div className="rounded-2xl border border-danger/30 bg-surface p-5 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-danger">Delete my data</h2>
          <p className="text-sm text-muted">
            Removes all your cloud rows, photos, and local device data. Sign out of your other
            devices first so they don&apos;t re-upload old data.
          </p>
        </div>

        {!confirmDeleteAll ? (
          <Button variant="danger" onClick={() => setConfirmDeleteAll(true)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete all my data</span>
          </Button>
        ) : (
          <div className="rounded-xl border border-danger/40 bg-danger/10 p-3 space-y-3">
            <p className="text-sm text-text">
              Are you sure? Have you signed out of your other devices first?
            </p>
            <div className="flex gap-2">
              <Button variant="danger" onClick={() => void handleDeleteAllData()} disabled={busy}>
                {busy ? 'Deleting...' : 'Yes, delete everything'}
              </Button>
              <Button variant="secondary" onClick={() => setConfirmDeleteAll(false)} disabled={busy}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </section>
  );
}
