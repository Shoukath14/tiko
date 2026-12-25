import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, BellOff, Plus, Send, Trash2 } from 'lucide-react';
import {
  createReminder,
  deleteReminder,
  restoreReminder,
  updateReminder,
} from '../../core/actions';
import { db } from '../../core/db';
import type { ReminderRecord } from '../../core/schema';
import {
  isPushSupported,
  isVapidConfigured,
  sendTestLocalNotification,
  subscribeToWebPush,
} from '../../core/sync/push';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { useToast } from '../../ui/Toast';

function defaultDateTimeLocal(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function RemindersSection() {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [trackerId, setTrackerId] = useState('');
  const [when, setWhen] = useState(() => defaultDateTimeLocal());
  const [repeat, setRepeat] = useState<ReminderRecord['repeat']>('none');
  const [pushBusy, setPushBusy] = useState(false);

  const data = useLiveQuery(async () => {
    const [reminders, trackers, settings] = await Promise.all([
      db.reminders.filter((r) => r.deleted_at === null).toArray(),
      db.trackers.filter((t) => t.deleted_at === null && !t.hidden).toArray(),
      db.settings.filter((s) => s.deleted_at === null).first(),
    ]);
    reminders.sort((a, b) => a.next_fire_at.localeCompare(b.next_fire_at));
    trackers.sort((a, b) => a.name.localeCompare(b.name));
    return {
      reminders,
      trackers,
      timezone: settings?.timezone ?? 'Asia/Kolkata',
    };
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || !when) return;

    const fireDate = new Date(when);
    if (Number.isNaN(fireDate.getTime())) return;

    await createReminder({
      title: trimmed,
      tracker_id: trackerId || null,
      next_fire_at: fireDate.toISOString(),
      repeat,
      timezone: data?.timezone ?? 'Asia/Kolkata',
      enabled: true,
    });
    setTitle('');
    showToast({ message: `Scheduled "${trimmed}"` });
  };

  const handleDelete = async (rem: ReminderRecord) => {
    await deleteReminder(rem.id);
    showToast({
      message: `Deleted reminder "${rem.title}"`,
      onUndo: async () => {
        await restoreReminder(rem.id);
      },
    });
  };

  const handleEnablePush = async () => {
    setPushBusy(true);
    try {
      await subscribeToWebPush();
      showToast({ message: 'Web Push enabled on this device' });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Failed to enable Web Push',
      });
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestNotification = async () => {
    try {
      await sendTestLocalNotification();
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Notification blocked or unsupported',
      });
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 space-y-5">
      <div>
        <h2 className="font-display text-base font-semibold">Reminders &amp; Notifications</h2>
        <p className="text-sm text-muted">
          In-app due reminders work offline. Web Push requires the app installed on your iPhone home
          screen (or browser permission on Android/desktop).
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {isPushSupported && isVapidConfigured ? (
          <Button variant="secondary" onClick={() => void handleEnablePush()} disabled={pushBusy}>
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span>{pushBusy ? 'Enabling...' : 'Enable Web Push'}</span>
          </Button>
        ) : null}
        <Button variant="secondary" onClick={() => void handleTestNotification()}>
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>Send test notification</span>
        </Button>
      </div>

      <form onSubmit={(e) => void handleCreate(e)} className="space-y-3 border-t border-border pt-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Reminder title"
            placeholder="e.g. Log habits, Drink water"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Select
            label="Tracker (optional)"
            value={trackerId}
            onChange={(e) => setTrackerId(e.target.value)}
          >
            <option value="">None</option>
            {(data?.trackers ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Next reminder"
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          />
          <Select
            label="Repeat"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as ReminderRecord['repeat'])}
          >
            <option value="none">Once</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </Select>
        </div>

        <Button type="submit" disabled={!title.trim()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add reminder</span>
        </Button>
      </form>

      {(data?.reminders ?? []).length > 0 ? (
        <div className="space-y-2 border-t border-border pt-4">
          {(data?.reminders ?? []).map((rem) => (
            <div
              key={rem.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-bg px-3 py-2"
            >
              <div className="min-w-0">
                <p className={`truncate text-sm font-medium ${rem.enabled ? 'text-text' : 'text-muted line-through'}`}>
                  {rem.title}
                </p>
                <p className="text-xs text-muted tabular-nums">
                  {new Date(rem.next_fire_at).toLocaleString()} · {rem.repeat}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void updateReminder(rem.id, { enabled: !rem.enabled })}
                  aria-label={rem.enabled ? `Pause ${rem.title}` : `Enable ${rem.title}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-text cursor-pointer"
                >
                  {rem.enabled ? <Bell className="h-4 w-4 text-accent" /> : <BellOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(rem)}
                  aria-label={`Delete reminder ${rem.title}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-danger/15 hover:text-danger cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
