import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app/App';
import { createReminder, savePushSubscription } from '../src/core/actions';
import { computeNextFireAt, isReminderDue } from '../src/core/calc/reminders';
import { db, ensureStarterData } from '../src/core/db';

describe('Phase 9: Reminders (In-app due list & Web Push)', () => {
  beforeEach(async () => {
    window.history.pushState({}, '', '/');
    await db.categories.clear();
    await db.trackers.clear();
    await db.reminders.clear();
    await db.push_subscriptions.clear();
    await db.outbox.clear();
    await db.settings.clear();
    localStorage.clear();
    await ensureStarterData(db);
  });

  it('computes next_fire_at accurately for none, daily, weekly, and monthly', () => {
    const base = '2026-12-23T09:00:00.000Z';
    expect(computeNextFireAt(base, 'none')).toBeNull();
    expect(computeNextFireAt(base, 'daily')).toBe('2026-12-24T09:00:00.000Z');
    expect(computeNextFireAt(base, 'weekly')).toBe('2026-12-30T09:00:00.000Z');
    expect(computeNextFireAt(base, 'monthly')).toBe('2027-01-23T09:00:00.000Z');
  });

  it('evaluates isReminderDue and saves push subscriptions with outbox', async () => {
    const past = await createReminder({
      title: 'Past due',
      next_fire_at: new Date(Date.now() - 60_000).toISOString(),
      repeat: 'daily',
      enabled: true,
    });
    const future = await createReminder({
      title: 'Future',
      next_fire_at: new Date(Date.now() + 3600_000).toISOString(),
      repeat: 'none',
      enabled: true,
    });

    expect(isReminderDue(past)).toBe(true);
    expect(isReminderDue(future)).toBe(false);

    const sub = await savePushSubscription({
      endpoint: 'https://fcm.googleapis.com/fcm/send/example-token',
      keys: { p256dh: 'key1', auth: 'auth1' },
    });
    expect(await db.outbox.get(`push_subscriptions:${sub.id}`)).toBeDefined();
  });

  it('shows due reminders on TodayPage and advances repeating reminder on Done', async () => {
    const user = userEvent.setup();
    const pastIso = new Date(Date.now() - 120_000).toISOString();
    const rem = await createReminder({
      title: 'Log evening journal',
      next_fire_at: pastIso,
      repeat: 'daily',
      enabled: true,
    });

    render(<App />);

    expect(await screen.findByText('Reminders due')).toBeInTheDocument();
    expect(screen.getByText('Log evening journal')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Done' }));

    await waitFor(async () => {
      const updated = await db.reminders.get(rem.id);
      expect(updated?.next_fire_at).not.toBe(pastIso);
      expect(updated?.enabled).toBe(true);
    });
  });
});
