import { afterEach, describe, expect, it } from 'vitest';
import {
  createCategory,
  createEntry,
  createGoal,
  createLink,
  createReminder,
  createTopic,
  createTrack,
  createTracker,
  deleteCategory,
  deleteEntry,
  deleteTracker,
  restoreEntry,
  updateEntry,
  updateSettings,
  updateTracker,
} from '../src/core/actions';
import {
  createDatabase,
  deterministicId,
  ensureStarterData,
  starterCategoryId,
  starterTrackerId,
  type TikoDB,
} from '../src/core/db';

const createdDbs: TikoDB[] = [];

function newTestDb(): TikoDB {
  const dbName = `tiko-test-${crypto.randomUUID()}`;
  const instance = createDatabase(dbName);
  createdDbs.push(instance);
  return instance;
}

afterEach(async () => {
  while (createdDbs.length > 0) {
    const instance = createdDbs.pop();
    if (instance) {
      await instance.delete();
    }
  }
});

describe('Phase 1: Data core', () => {
  it('validates input with Zod and writes record + outbox atomically', async () => {
    const testDb = newTestDb();

    const cat = await createCategory({ name: 'Health', icon: 'heart', sort: 0 }, testDb);
    const tracker = await createTracker(
      {
        category_id: cat.id,
        name: 'Habits',
        kind: 'check',
        fields: [{ id: 'f_note', name: 'Note', type: 'text' }],
      },
      testDb,
    );

    const entry = await createEntry(
      {
        tracker_id: tracker.id,
        local_date: '2026-12-23',
        data: { done: true, custom: { f_note: 'Morning run' } },
      },
      testDb,
    );

    const stored = await testDb.entries.get(entry.id);
    expect(stored?.data).toEqual({ done: true, custom: { f_note: 'Morning run' } });

    const outboxRow = await testDb.outbox.get(`entries:${entry.id}`);
    expect(outboxRow).toBeDefined();
    expect(outboxRow?.table).toBe('entries');
    expect(outboxRow?.record_id).toBe(entry.id);
  });

  it('rejects invalid input via Zod before touching IndexedDB', async () => {
    const testDb = newTestDb();

    await expect(
      createCategory({ name: '   ', icon: 'folder', sort: 0 }, testDb),
    ).rejects.toThrow();

    await expect(
      createEntry(
        {
          tracker_id: 'not-a-uuid',
          local_date: '23-12-2026',
          data: {},
        },
        testDb,
      ),
    ).rejects.toThrow();

    expect(await testDb.categories.count()).toBe(0);
    expect(await testDb.outbox.count()).toBe(0);
  });

  it('supports update, soft-delete, and restore with outbox tracking', async () => {
    const testDb = newTestDb();
    const cat = await createCategory({ name: 'Money', icon: 'indian-rupee', sort: 0 }, testDb);
    const tracker = await createTracker(
      { category_id: cat.id, name: 'Expenses', kind: 'money' },
      testDb,
    );
    const entry = await createEntry(
      {
        tracker_id: tracker.id,
        local_date: '2026-12-23',
        data: { amount_paise: 15000, direction: 'out' },
      },
      testDb,
    );

    const updated = await updateEntry(
      entry.id,
      { data: { amount_paise: 20000, direction: 'out' } },
      testDb,
    );
    expect(updated.data).toEqual({ amount_paise: 20000, direction: 'out' });

    const deleted = await deleteEntry(entry.id, testDb);
    expect(deleted.deleted_at).not.toBeNull();

    const restored = await restoreEntry(entry.id, testDb);
    expect(restored.deleted_at).toBeNull();
    expect(await testDb.outbox.get(`entries:${entry.id}`)).toBeDefined();
  });

  it('prevents changing a custom field type once a tracker has entries', async () => {
    const testDb = newTestDb();
    const cat = await createCategory({ name: 'Skills', icon: 'code', sort: 0 }, testDb);
    const tracker = await createTracker(
      {
        category_id: cat.id,
        name: 'DSA',
        kind: 'list',
        fields: [{ id: 'f_diff', name: 'Difficulty', type: 'choice', options: ['Easy', 'Med'] }],
      },
      testDb,
    );

    await createEntry(
      {
        tracker_id: tracker.id,
        local_date: '2026-12-23',
        data: { title: 'Two Sum', custom: { f_diff: 'Easy' } },
      },
      testDb,
    );

    await expect(
      updateTracker(
        tracker.id,
        {
          fields: [{ id: 'f_diff', name: 'Difficulty', type: 'number' }],
        },
        testDb,
      ),
    ).rejects.toThrow('Cannot change a field type once the tracker has entries');
  });

  it('persists data across database reopen (simulated reload)', async () => {
    const dbName = `tiko-reload-${crypto.randomUUID()}`;
    const first = createDatabase(dbName);
    createdDbs.push(first);

    const cat = await createCategory({ name: 'Core', icon: 'sun', sort: 0 }, first);
    const tracker = await createTracker({ category_id: cat.id, name: 'Water', kind: 'number' }, first);
    const entry = await createEntry(
      { tracker_id: tracker.id, local_date: '2026-12-23', data: { value: 2.5, unit: 'L' } },
      first,
    );
    first.close();

    const reopened = createDatabase(dbName);
    createdDbs.push(reopened);
    const loaded = await reopened.entries.get(entry.id);
    expect(loaded?.id).toBe(entry.id);
    expect(loaded?.data).toEqual({ value: 2.5, unit: 'L' });
  });

  it('creates tracks, topics, goals, reminders, links, and settings (fixed INR)', async () => {
    const testDb = newTestDb();
    const cat = await createCategory({ name: 'Academics', icon: 'book', sort: 0 }, testDb);
    const tracker = await createTracker({ category_id: cat.id, name: 'Study', kind: 'duration' }, testDb);
    const track = await createTrack({ category_id: cat.id, name: 'CSE211' }, testDb);
    const topic = await createTopic({ track_id: track.id, name: 'Trees', est_hours: 4 }, testDb);

    const e1 = await createEntry(
      {
        tracker_id: tracker.id,
        track_id: track.id,
        topic_id: topic.id,
        local_date: '2026-12-23',
        data: { minutes: 45 },
      },
      testDb,
    );
    const e2 = await createEntry(
      { tracker_id: tracker.id, local_date: '2026-12-23', data: { minutes: 30 } },
      testDb,
    );

    const link = await createLink(
      { from_entry_id: e1.id, to_entry_id: e2.id, relation: 'follow_up' },
      testDb,
    );
    expect(link.relation).toBe('follow_up');

    const goal = await createGoal(
      {
        name: 'Study 10h weekly',
        tracker_ids: [tracker.id],
        period: 'week',
        metric: 'sum',
        field: 'minutes',
        target: 600,
      },
      testDb,
    );
    expect(goal.active).toBe(true);

    const reminder = await createReminder(
      {
        tracker_id: tracker.id,
        title: 'Log study',
        next_fire_at: '2026-12-24T09:00:00.000Z',
        repeat: 'daily',
      },
      testDb,
    );
    expect(reminder.enabled).toBe(true);

    const settings = await updateSettings({ accent: 'blue', week_start: 'sunday' }, testDb);
    expect(settings.currency).toBe('INR');
    expect(settings.accent).toBe('blue');
    expect(settings.week_start).toBe('sunday');
  });

  it('seeds fixed-ID starter data and never recreates hidden or deleted starters', async () => {
    const dbA = newTestDb();
    const dbB = newTestDb();

    await ensureStarterData(dbA);
    await ensureStarterData(dbB);

    const habitsIdA = starterTrackerId('daily-core', 'habits');
    const habitsIdB = starterTrackerId('daily-core', 'habits');
    expect(habitsIdA).toBe(habitsIdB);
    expect(habitsIdA).toBe(deterministicId('tracker:daily-core:habits'));

    expect(await dbA.categories.count()).toBe(12);
    expect(await dbB.categories.count()).toBe(12);

    // Delete a starter category and hide a starter tracker, then re-run seed
    const hobbiesCatId = starterCategoryId('hobbies-and-extras');
    const nexoraTrackerId = starterTrackerId('work-and-startup', 'nexora-milestones');

    await deleteCategory(hobbiesCatId, dbA);
    await deleteTracker(nexoraTrackerId, dbA);
    await ensureStarterData(dbA);

    const deletedCat = await dbA.categories.get(hobbiesCatId);
    const deletedTracker = await dbA.trackers.get(nexoraTrackerId);
    expect(deletedCat?.deleted_at).not.toBeNull();
    expect(deletedTracker?.deleted_at).not.toBeNull();
  });
});
