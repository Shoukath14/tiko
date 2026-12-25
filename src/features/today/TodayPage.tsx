import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, Bell, CalendarClock, Check, Flame, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  createEntry,
  deleteEntry,
  restoreEntry,
  updateEntry,
  updateReminder,
} from '../../core/actions';
import { todayLocalDate } from '../../core/calc/dates';
import { evaluateGoal } from '../../core/calc/goals';
import { computeNextFireAt, isReminderDue, snoozeOneHourIso } from '../../core/calc/reminders';
import { calculateStreak } from '../../core/calc/streaks';
import { db, starterTrackerId } from '../../core/db';
import type { EntryRecord, ReminderRecord } from '../../core/schema';
import { getKindModule } from '../../kinds/registry';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Input } from '../../ui/Input';
import { ProgressRing } from '../../ui/ProgressRing';
import { useToast } from '../../ui/Toast';
import { useQuickAdd } from '../add/QuickAddContext';

export function TodayPage() {
  const today = todayLocalDate();
  const { openQuickAdd } = useQuickAdd();
  const { showToast } = useToast();
  const [priorityText, setPriorityText] = useState('');

  const top3TrackerId = starterTrackerId('daily-core', 'top-3');

  const data = useLiveQuery(async () => {
    const [trackers, allEntries, goals, settings, reminders] = await Promise.all([
      db.trackers.filter((t) => t.deleted_at === null && !t.hidden).toArray(),
      db.entries.filter((e) => e.deleted_at === null).toArray(),
      db.goals.filter((g) => g.deleted_at === null && g.active).toArray(),
      db.settings.filter((s) => s.deleted_at === null).first(),
      db.reminders.filter((r) => r.deleted_at === null && r.enabled).toArray(),
    ]);

    const now = new Date();
    const dueReminders = reminders
      .filter((r) => isReminderDue(r, now))
      .sort((a, b) => a.next_fire_at.localeCompare(b.next_fire_at));

    const trackerById = new Map(trackers.map((t) => [t.id, t]));
    const weekStart = settings?.week_start ?? 'monday';

    const goalRings = goals.map((goal) => ({
      goal,
      evalResult: evaluateGoal(goal, allEntries, today, weekStart),
    }));

    const todayEntries = allEntries.filter((e) => e.local_date === today);
    const top3Entries = todayEntries.filter((e) => e.tracker_id === top3TrackerId);

    const checkTrackers = trackers
      .filter((t) => t.kind === 'check')
      .sort((a, b) => a.name.localeCompare(b.name));

    const checkEntriesByTracker = new Map<string, EntryRecord[]>();
    for (const e of allEntries) {
      if (e.data.done !== false) {
        const list = checkEntriesByTracker.get(e.tracker_id) ?? [];
        list.push(e);
        checkEntriesByTracker.set(e.tracker_id, list);
      }
    }

    const habitCards = checkTrackers.map((tracker) => {
      const entries = checkEntriesByTracker.get(tracker.id) ?? [];
      const todayEntry = entries.find((e) => e.local_date === today);
      const streak = calculateStreak({
        completedDates: entries.map((e) => e.local_date),
        schedule: tracker.schedule,
        today,
      });
      return { tracker, todayEntry, streak };
    });

    const dateTrackerIds = new Set(trackers.filter((t) => t.kind === 'date').map((t) => t.id));
    const pendingDateEntries = allEntries
      .filter((e) => dateTrackerIds.has(e.tracker_id) && e.data.done !== true)
      .map((e) => ({
        entry: e,
        tracker: trackerById.get(e.tracker_id),
        dueDate: typeof e.data.due_date === 'string' ? e.data.due_date : e.local_date,
        title: typeof e.data.title === 'string' && e.data.title ? e.data.title : 'Deadline',
      }))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const dueOrOverdue = pendingDateEntries.filter((d) => d.dueDate <= today);
    const upcomingDeadlines = pendingDateEntries.filter((d) => d.dueDate > today).slice(0, 5);

    const recentEntries = [...todayEntries].sort((a, b) =>
      b.occurred_at.localeCompare(a.occurred_at),
    );

    return {
      goalRings,
      top3Entries,
      habitCards,
      dueOrOverdue,
      upcomingDeadlines,
      recentEntries,
      dueReminders,
      trackerById,
    };
  }, [today, top3TrackerId]);

  const toggleHabit = async (trackerId: string, trackerName: string, existingEntryId?: string) => {
    if (existingEntryId) {
      await deleteEntry(existingEntryId);
      showToast({
        message: `Unchecked ${trackerName}`,
        onUndo: async () => {
          await restoreEntry(existingEntryId);
        },
      });
    } else {
      const created = await createEntry({
        tracker_id: trackerId,
        local_date: today,
        data: { done: true },
      });
      showToast({
        message: `Logged ${trackerName}`,
        onUndo: async () => {
          await deleteEntry(created.id);
        },
      });
    }
  };

  const handleAddPriority = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = priorityText.trim();
    if (!trimmed) return;
    await createEntry({
      tracker_id: top3TrackerId,
      local_date: today,
      data: { title: trimmed, status: 'todo', note: '' },
    });
    setPriorityText('');
  };

  const togglePriority = async (entry: EntryRecord) => {
    const nextStatus = entry.data.status === 'done' ? 'todo' : 'done';
    await updateEntry(entry.id, { data: { ...entry.data, status: nextStatus } });
  };

  const markDateDone = async (entry: EntryRecord, title: string) => {
    await updateEntry(entry.id, { data: { ...entry.data, done: true } });
    showToast({
      message: `Completed "${title}"`,
      onUndo: async () => {
        await updateEntry(entry.id, { data: { ...entry.data, done: false } });
      },
    });
  };

  const handleCompleteReminder = async (rem: ReminderRecord) => {
    const next = computeNextFireAt(rem.next_fire_at, rem.repeat);
    await updateReminder(rem.id, next ? { next_fire_at: next } : { enabled: false });
    showToast({
      message: `Completed "${rem.title}"`,
      onUndo: async () => {
        await updateReminder(rem.id, { next_fire_at: rem.next_fire_at, enabled: rem.enabled });
      },
    });
  };

  const handleSnoozeReminder = async (rem: ReminderRecord) => {
    await updateReminder(rem.id, { next_fire_at: snoozeOneHourIso() });
    showToast({ message: `Snoozed "${rem.title}" for 1h` });
  };

  return (
    <section aria-labelledby="today-heading" className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 id="today-heading" className="font-display text-2xl font-bold tracking-tight">
            Today
          </h1>
          <p className="mt-1 text-sm text-muted tabular-nums">{today}</p>
        </div>
        <Button onClick={() => openQuickAdd()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Quick Add</span>
        </Button>
      </div>

      {!data ? (
        <p className="text-sm text-muted">Loading today&apos;s items...</p>
      ) : (
        <>
          {/* Goal Rings */}
          {data.goalRings.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-text">Goals</h2>
                <Link to="/goals" className="text-xs font-medium text-accent no-underline hover:underline">
                  Manage
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.goalRings.map(({ goal, evalResult }) => (
                  <Link key={goal.id} to="/goals" className="block no-underline">
                    <Card className="flex items-center gap-3 transition-colors duration-150 hover:border-accent/60 hover:bg-raised">
                      <ProgressRing percent={evalResult.percent} size={52} strokeWidth={5} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text">{goal.name}</p>
                        <p className="text-xs text-muted tabular-nums">
                          {evalResult.actual} / {evalResult.target} · pace {evalResult.expectedPace}
                        </p>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {/* Top 3 Priorities */}
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-text">
              Top 3 priorities
            </h2>
            {data.top3Entries.length < 3 ? (
              <form onSubmit={(e) => void handleAddPriority(e)} className="flex gap-2">
                <div className="flex-1 sm:max-w-sm">
                  <Input
                    aria-label="Add top priority"
                    placeholder="Add a priority for today..."
                    value={priorityText}
                    onChange={(e) => setPriorityText(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="secondary" disabled={!priorityText.trim()}>
                  Add
                </Button>
              </form>
            ) : null}

            {data.top3Entries.length > 0 ? (
              <div className="space-y-2">
                {data.top3Entries.slice(0, 3).map((entry) => {
                  const done = entry.data.status === 'done';
                  const title = typeof entry.data.title === 'string' ? entry.data.title : 'Priority';
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => void togglePriority(entry)}
                      className="flex min-h-12 w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 py-2.5 text-left transition-colors duration-150 hover:bg-raised cursor-pointer"
                    >
                      <span className={`text-sm font-medium ${done ? 'line-through text-muted' : 'text-text'}`}>
                        {title}
                      </span>
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-lg border ${
                          done
                            ? 'border-accent bg-accent text-on-accent'
                            : 'border-border bg-bg text-transparent'
                        }`}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Due Reminders */}
          {data.dueReminders.length > 0 ? (
            <div className="space-y-3">
              <h2 className="font-display text-base font-semibold text-text">
                Reminders due
              </h2>
              <div className="space-y-2">
                {data.dueReminders.map((rem) => (
                  <Card key={rem.id} className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Bell className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text">{rem.title}</p>
                        <p className="text-xs text-muted tabular-nums">
                          {new Date(rem.next_fire_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {rem.repeat !== 'none' ? ` · ${rem.repeat}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        variant="ghost"
                        onClick={() => void handleSnoozeReminder(rem)}
                        className="min-h-9 px-3 text-xs"
                      >
                        Snooze 1h
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => void handleCompleteReminder(rem)}
                        className="min-h-9 px-3 text-xs"
                      >
                        Done
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ) : null}

          {/* Due & Overdue */}
          {data.dueOrOverdue.length > 0 ? (
            <div className="space-y-3">
              <h2 className="font-display text-base font-semibold text-text">
                Due &amp; overdue
              </h2>
              <div className="space-y-2">
                {data.dueOrOverdue.map(({ entry, tracker, dueDate, title }) => {
                  const isOverdue = dueDate < today;
                  return (
                    <Card key={entry.id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <AlertTriangle
                          className={`h-4 w-4 shrink-0 ${isOverdue ? 'text-danger' : 'text-warning'}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-text">{title}</p>
                          <p className="text-xs text-muted tabular-nums">
                            {tracker?.name ?? 'Due'} · {isOverdue ? `Overdue (${dueDate})` : 'Due today'}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        onClick={() => void markDateDone(entry, title)}
                        className="min-h-9 px-3 text-xs"
                      >
                        Done
                      </Button>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Today's Habits with Streaks */}
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-text">
              Today&apos;s habits
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {data.habitCards.map(({ tracker, todayEntry, streak }) => {
                const checked = Boolean(todayEntry);
                return (
                  <button
                    key={tracker.id}
                    type="button"
                    onClick={() => void toggleHabit(tracker.id, tracker.name, todayEntry?.id)}
                    aria-pressed={checked}
                    className={`flex min-h-16 items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors duration-150 cursor-pointer ${
                      checked
                        ? 'border-accent/60 bg-accent/10 text-text'
                        : 'border-border bg-surface text-text hover:bg-raised'
                    }`}
                  >
                    <div>
                      <span className="block text-sm font-medium">{tracker.name}</span>
                      {streak.best > 0 ? (
                        <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted tabular-nums">
                          <Flame className="h-3 w-3 text-accent" aria-hidden="true" />
                          {streak.current}d · best {streak.best}d
                        </span>
                      ) : null}
                    </div>
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-lg border ${
                        checked
                          ? 'border-accent bg-accent text-on-accent'
                          : 'border-border bg-bg text-transparent'
                      }`}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Next Exams & Deadlines */}
          {data.upcomingDeadlines.length > 0 ? (
            <div className="space-y-3">
              <h2 className="font-display text-base font-semibold text-text">
                Next exams &amp; deadlines
              </h2>
              <div className="space-y-2">
                {data.upcomingDeadlines.map(({ entry, tracker, dueDate, title }) => (
                  <Card key={entry.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CalendarClock className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text">{title}</p>
                        <p className="text-xs text-muted">{tracker?.name ?? 'Deadline'}</p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-muted tabular-nums">{dueDate}</span>
                  </Card>
                ))}
              </div>
            </div>
          ) : null}

          {/* Logged Today */}
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-text">
              Logged today
            </h2>
            {data.recentEntries.length === 0 ? (
              <EmptyState
                title="Nothing logged today yet"
                description="Tap a habit above or press Quick Add to log an expense, task, or habit."
                action={
                  <Button onClick={() => openQuickAdd()}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add entry</span>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {data.recentEntries.map((entry) => {
                  const tracker = data.trackerById.get(entry.tracker_id);
                  if (!tracker) return null;
                  const mod = getKindModule(tracker.kind);
                  if (!mod) return null;
                  return (
                    <Link
                      key={entry.id}
                      to={`/tracker/${tracker.id}`}
                      className="block no-underline"
                    >
                      <Card className="space-y-1 transition-colors duration-150 hover:border-accent/50 hover:bg-raised">
                        <p className="text-xs font-medium text-muted">{tracker.name}</p>
                        <mod.Row tracker={tracker} entry={entry} />
                      </Card>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
