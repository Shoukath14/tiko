import { afterEach, describe, expect, it } from 'vitest';
import {
  createCategory,
  createEntry,
  createGoal,
  createTopic,
  createTrack,
  createTracker,
  updateEntry,
} from '../src/core/actions';
import {
  applyJsonImport,
  deleteAllMyData,
  exportAllJson,
  exportTrackerCsv,
  previewJsonImport,
} from '../src/core/actions/backup';
import { createDatabase, ensureStarterData, type TikoDB } from '../src/core/db';

const createdDbs: TikoDB[] = [];

function newTestDb(): TikoDB {
  const instance = createDatabase(`tiko-safety-${crypto.randomUUID()}`);
  createdDbs.push(instance);
  return instance;
}

afterEach(async () => {
  while (createdDbs.length > 0) {
    const db = createdDbs.pop();
    if (db) await db.delete();
  }
});

describe('Phase 8: Safety (Export, Import, Delete Data)', () => {
  it('exports everything to JSON and restores into an empty app', async () => {
    const source = newTestDb();
    await ensureStarterData(source);

    const cat = await createCategory({ name: 'Custom Cat', icon: 'star', sort: 99 }, source);
    const tracker = await createTracker({ category_id: cat.id, name: 'Focus', kind: 'duration' }, source);
    const track = await createTrack({ category_id: cat.id, name: 'Rust' }, source);
    const topic = await createTopic({ track_id: track.id, name: 'Ownership', est_hours: 3 }, source);
    const entry = await createEntry(
      {
        tracker_id: tracker.id,
        track_id: track.id,
        topic_id: topic.id,
        local_date: '2026-12-23',
        data: { minutes: 60 },
      },
      source,
    );
    const goal = await createGoal(
      {
        name: 'Rust 5h/wk',
        tracker_ids: [tracker.id],
        period: 'week',
        metric: 'sum',
        field: 'minutes',
        target: 300,
      },
      source,
    );

    const exported = await exportAllJson(source);
    expect(exported.version).toBe(1);
    expect(exported.includes_photos).toBe(false);

    const rawJson = JSON.stringify(exported);
    const preview = previewJsonImport(rawJson);
    expect(preview.valid).toBe(true);
    if (!preview.valid) return;

    // Import into a completely empty app DB
    const target = newTestDb();
    const merged = await applyJsonImport(preview.payload, target);
    expect(merged).toBeGreaterThan(0);

    expect((await target.categories.get(cat.id))?.name).toBe('Custom Cat');
    expect((await target.trackers.get(tracker.id))?.name).toBe('Focus');
    expect((await target.tracks.get(track.id))?.name).toBe('Rust');
    expect((await target.topics.get(topic.id))?.name).toBe('Ownership');
    expect((await target.entries.get(entry.id))?.data).toEqual({ minutes: 60 });
    expect((await target.goals.get(goal.id))?.name).toBe('Rust 5h/wk');
  });

  it('rejects invalid JSON or wrong backup schema with Zod', () => {
    expect(previewJsonImport('not json').valid).toBe(false);
    expect(previewJsonImport(JSON.stringify({ version: 2, data: {} })).valid).toBe(false);
  });

  it('merges by ID without overwriting newer local edits', async () => {
    const dbA = newTestDb();
    const cat = await createCategory({ name: 'Money', icon: 'indian-rupee', sort: 0 }, dbA);
    const tracker = await createTracker({ category_id: cat.id, name: 'Expenses', kind: 'money' }, dbA);
    const entry = await createEntry(
      { tracker_id: tracker.id, local_date: '2026-12-23', data: { amount_paise: 10000 } },
      dbA,
    );

    const olderBackup = await exportAllJson(dbA);

    await new Promise((r) => setTimeout(r, 15));
    await updateEntry(entry.id, { data: { amount_paise: 25000 } }, dbA);

    await applyJsonImport(olderBackup, dbA);
    const current = await dbA.entries.get(entry.id);
    expect(current?.data).toEqual({ amount_paise: 25000 });
  });

  it('exports tracker entries as CSV and deletes all local data cleanly', async () => {
    const testDb = newTestDb();
    await ensureStarterData(testDb);
    const cat = await createCategory({ name: 'Test', icon: 'star', sort: 0 }, testDb);
    const tracker = await createTracker({ category_id: cat.id, name: 'Water', kind: 'number' }, testDb);
    await createEntry(
      { tracker_id: tracker.id, local_date: '2026-12-23', data: { value: 2, unit: 'L' } },
      testDb,
    );

    const csv = exportTrackerCsv(tracker, await testDb.entries.toArray());
    expect(csv).toContain('id,local_date,occurred_at,track_id,topic_id,data_json');
    expect(csv).toContain('2026-12-23');

    await deleteAllMyData({ database: testDb });
    expect(await testDb.entries.count()).toBe(0);
    expect(await testDb.categories.get(cat.id)).toBeUndefined();
    expect(await testDb.categories.count()).toBe(12);
  });
});
