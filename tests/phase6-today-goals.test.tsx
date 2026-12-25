import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app/App';
import {
  createEntry,
  createGoal,
  deleteEntry,
  restoreEntry,
  updateEntry,
} from '../src/core/actions';
import { evaluateGoal } from '../src/core/calc/goals';
import { calculateStreak } from '../src/core/calc/streaks';
import { db, ensureStarterData, starterTrackerId } from '../src/core/db';

describe('Phase 6: Today and goals (streaks, expected pace, goal updates)', () => {
  beforeEach(async () => {
    window.history.pushState({}, '', '/');
    await db.categories.clear();
    await db.trackers.clear();
    await db.entries.clear();
    await db.goals.clear();
    await db.outbox.clear();
    await db.settings.clear();
    localStorage.clear();
    await ensureStarterData(db);
  });

  it('calculates streaks across week and month boundaries on scheduled days only', () => {
    // Crossing month boundary: Nov 29, Nov 30, Dec 01, Dec 02
    const daily = calculateStreak({
      completedDates: ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'],
      today: '2026-12-02',
    });
    expect(daily).toEqual({ current: 4, best: 4 });

    // Scheduled Mon (1), Wed (3), Fri (5) only:
    // 2026-11-27 (Fri), 2026-11-30 (Mon), 2026-12-02 (Wed), 2026-12-04 (Fri)
    // Tue/Thu/Sat/Sun misses must NOT break the streak
    const mwf = calculateStreak({
      completedDates: ['2026-11-27', '2026-11-30', '2026-12-02', '2026-12-04'],
      schedule: { days: [1, 3, 5] },
      today: '2026-12-05', // Saturday (unscheduled)
    });
    expect(mwf).toEqual({ current: 4, best: 4 });

    // Historical best preserved even after a miss
    const afterMiss = calculateStreak({
      completedDates: ['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-25'],
      today: '2026-11-25',
    });
    expect(afterMiss).toEqual({ current: 1, best: 3 });
  });

  it('updates goal totals accurately after create, edit, delete, and restore', async () => {
    const studyId = starterTrackerId('academics', 'study-hours');
    const goal = await createGoal({
      name: 'Study 120m/week',
      tracker_ids: [studyId],
      period: 'week',
      metric: 'sum',
      field: 'minutes',
      target: 140,
    });

    // 2026-12-23 is a Wednesday. With week_start=monday, Mon=21, Tue=22, Wed=23 (3/7 elapsed -> expectedPace = 60)
    const e1 = await createEntry({
      tracker_id: studyId,
      local_date: '2026-12-21',
      data: { minutes: 40 },
    });
    const e2 = await createEntry({
      tracker_id: studyId,
      local_date: '2026-12-23',
      data: { minutes: 30 },
    });

    let allEntries = await db.entries.toArray();
    let res = evaluateGoal(goal, allEntries, '2026-12-23', 'monday');
    expect(res.actual).toBe(70);
    expect(res.expectedPace).toBe(60);
    expect(res.paceStatus).toBe('ahead');

    // Edit e2 -> 50 minutes (total 90)
    await updateEntry(e2.id, { data: { minutes: 50 } });
    allEntries = await db.entries.toArray();
    res = evaluateGoal(goal, allEntries, '2026-12-23', 'monday');
    expect(res.actual).toBe(90);

    // Delete e1 -> total 50 (behind expectedPace 60)
    await deleteEntry(e1.id);
    allEntries = await db.entries.toArray();
    res = evaluateGoal(goal, allEntries, '2026-12-23', 'monday');
    expect(res.actual).toBe(50);
    expect(res.paceStatus).toBe('behind');

    // Restore e1 -> total 90 again
    await restoreEntry(e1.id);
    allEntries = await db.entries.toArray();
    res = evaluateGoal(goal, allEntries, '2026-12-23', 'monday');
    expect(res.actual).toBe(90);
  });

  it('respects week_start setting (monday vs sunday) in goal evaluation', async () => {
    const habitsId = starterTrackerId('daily-core', 'habits');
    const goal = await createGoal({
      name: 'Habits weekly',
      tracker_ids: [habitsId],
      period: 'week',
      metric: 'days_met',
      target: 7,
    });

    // 2026-12-20 is Sunday, 2026-12-21 is Monday
    await createEntry({ tracker_id: habitsId, local_date: '2026-12-20', data: { done: true } });
    const entries = await db.entries.toArray();

    // On Monday 2026-12-21: Monday-start week does NOT include Sunday Dec 20
    expect(evaluateGoal(goal, entries, '2026-12-21', 'monday').actual).toBe(0);
    // Sunday-start week DOES include Sunday Dec 20
    expect(evaluateGoal(goal, entries, '2026-12-21', 'sunday').actual).toBe(1);
  });

  it('updates Goal rings on TodayPage live when habits are toggled', async () => {
    const user = userEvent.setup();
    const habitsId = starterTrackerId('daily-core', 'habits');

    await createGoal({
      name: 'Daily Habit Ring',
      tracker_ids: [habitsId],
      period: 'day',
      metric: 'count',
      target: 1,
    });

    render(<App />);

    expect(await screen.findByText('Daily Habit Ring')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Habits/ }));

    await waitFor(() => {
      expect(screen.getByText('100%')).toBeInTheDocument();
    });
  });
});
