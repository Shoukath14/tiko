import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app/App';
import { createEntry } from '../src/core/actions';
import { todayLocalDate } from '../src/core/calc/dates';
import { db, ensureStarterData, starterCategoryId, starterTrackerId } from '../src/core/db';

function firstOf(elements: HTMLElement[]): HTMLElement {
  const first = elements[0];
  if (!first) {
    throw new Error('Expected at least one matching element');
  }
  return first;
}

describe('Phase 4: All tracker kinds & custom fields', () => {
  beforeEach(async () => {
    window.history.pushState({}, '', '/');
    await db.categories.clear();
    await db.trackers.clear();
    await db.entries.clear();
    await db.outbox.clear();
    await db.blobs.clear();
    await db.settings.clear();
    localStorage.clear();
    await ensureStarterData(db);
  });

  it('creates a custom tracker with custom fields, logs an entry, and preserves data when hiding a field', async () => {
    const user = userEvent.setup();
    const dailyId = starterCategoryId('daily-core');
    window.history.pushState({}, '', `/category/${dailyId}`);
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'New tracker' }));
    await user.type(await screen.findByLabelText('Tracker name'), 'Focus Sprint');
    await user.selectOptions(screen.getByLabelText('Type'), 'duration');

    // Add a custom text field
    await user.type(screen.getByLabelText('Custom field name'), 'Topic');
    await user.click(screen.getByRole('button', { name: 'Add field' }));

    await user.click(screen.getByRole('button', { name: 'Create tracker' }));
    expect(await screen.findByText('Saved to Focus Sprint').catch(() => null)).toBeNull();
    expect(await screen.findByText('Focus Sprint')).toBeInTheDocument();

    // Open the custom tracker and log an entry
    await user.click(screen.getByText('Focus Sprint'));
    await user.click(await screen.findByRole('button', { name: 'Log' }));

    await user.type(await screen.findByLabelText('Duration (minutes)'), '45');
    await user.type(screen.getByLabelText('Topic'), 'Algorithms');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('45m')).toBeInTheDocument();
    expect(await screen.findByText('Algorithms')).toBeInTheDocument();

    // Hide the custom field via Fields modal; verify entry.data.custom is still kept in DB
    await user.click(screen.getByRole('button', { name: 'Fields' }));
    await user.click(await screen.findByRole('button', { name: 'Hide field Topic' }));
    await user.click(screen.getByRole('button', { name: 'Save tracker' }));

    const entries = await db.entries.toArray();
    expect(entries).toHaveLength(1);
    const customObj = entries[0]?.data.custom as Record<string, unknown>;
    expect(Object.values(customObj)).toContain('Algorithms');
  });

  it('logs entries for number, scale, progress, sets, and date kinds', async () => {
    const user = userEvent.setup();

    // Seed one entry for each new kind via actions and verify TrackerPage renders them
    const waterId = starterTrackerId('daily-core', 'water');
    const moodId = starterTrackerId('daily-core', 'mood');
    const booksId = starterTrackerId('watch-listen-read', 'books');
    const setsId = starterTrackerId('fitness-and-food', 'sets');
    const examsId = starterTrackerId('academics', 'exams');

    const today = todayLocalDate();
    await createEntry({ tracker_id: waterId, local_date: today, data: { value: 2.5, unit: 'L' } });
    await createEntry({ tracker_id: moodId, local_date: today, data: { value: 4 } });
    await createEntry({ tracker_id: booksId, local_date: today, data: { current: 120, total: 300 } });
    await createEntry({
      tracker_id: setsId,
      local_date: today,
      data: { exercise: 'Squat', sets: [{ reps: 8, weight: 80 }] },
    });
    await createEntry({
      tracker_id: examsId,
      local_date: today,
      data: { title: 'OS Final', due_date: '2026-12-30', repeat: 'none', done: false },
    });

    render(<App />);
    expect(await screen.findByText('2.5')).toBeInTheDocument();
    expect(screen.getByText('4/5')).toBeInTheDocument();
    expect(screen.getByText('40%')).toBeInTheDocument();
    expect(screen.getByText('Squat')).toBeInTheDocument();
    expect(screen.getAllByText('OS Final').length).toBeGreaterThanOrEqual(1);

    // Also test Quick Add sets form interactively
    await user.click(firstOf(screen.getAllByRole('button', { name: 'Quick add entry' })));
    await user.selectOptions(await screen.findByLabelText('Tracker'), setsId);
    await user.type(await screen.findByLabelText('Exercise'), 'Deadlift');
    await user.click(screen.getByRole('button', { name: 'Add set' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Deadlift')).toBeInTheDocument();
  });
});
