import { afterEach, describe, expect, it } from 'vitest';
import { evaluateGoal } from '../src/core/calc/goals';
import { calculateStreak } from '../src/core/calc/streaks';
import { createDatabase, ensureStarterData, starterTrackerId, type TikoDB } from '../src/core/db';
import type { EntryRecord, GoalRecord } from '../src/core/schema';

const createdDbs: TikoDB[] = [];

function newTestDb(): TikoDB {
  const instance = createDatabase(`tiko-perf-${crypto.randomUUID()}`);
  createdDbs.push(instance);
  return instance;
}

afterEach(async () => {
  while (createdDbs.length > 0) {
    const db = createdDbs.pop();
    if (db) await db.delete();
  }
});

describe('Phase 10: 50,000-entry scale & performance', () => {
  it('queries indexed entries and computes goals/streaks across 50,000 entries quickly', async () => {
    const testDb = newTestDb();
    await ensureStarterData(testDb);

    const expensesId = starterTrackerId('money', 'expenses');
    const habitsId = starterTrackerId('daily-core', 'habits');
    const now = '2026-12-25T10:00:00.000Z';

    const batch: EntryRecord[] = new Array(50_000);
    for (let i = 0; i < 50_000; i++) {
      const day = String((i % 28) + 1).padStart(2, '0');
      const month = String((i % 12) + 1).padStart(2, '0');
      const isHabit = i % 5 === 0;
      batch[i] = {
        id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
        user_id: null,
        created_at: now,
        updated_at: now,
        deleted_at: null,
        server_updated_at: null,
        tracker_id: isHabit ? habitsId : expensesId,
        track_id: null,
        topic_id: null,
        local_date: `2026-${month}-${day}`,
        occurred_at: now,
        data: isHabit ? { done: true } : { amount_paise: 1000, direction: 'out' },
      };
    }

    await testDb.entries.bulkAdd(batch);

    const t0 = performance.now();
    const habitEntries = await testDb.entries.where('tracker_id').equals(habitsId).toArray();
    const streak = calculateStreak({
      completedDates: habitEntries.map((e) => e.local_date),
      today: '2026-12-25',
    });

    const goal: GoalRecord = {
      id: '11111111-1111-4111-8111-111111111111',
      user_id: null,
      created_at: now,
      updated_at: now,
      deleted_at: null,
      server_updated_at: null,
      name: 'Annual spend',
      tracker_ids: [expensesId],
      track_id: null,
      period: 'year',
      metric: 'count',
      field: null,
      target: 50_000,
      active: true,
    };
    const evalRes = evaluateGoal(goal, habitEntries, '2026-12-25', 'monday');
    const elapsedMs = performance.now() - t0;

    expect(habitEntries).toHaveLength(10_000);
    expect(streak.best).toBeGreaterThan(0);
    expect(evalRes.target).toBe(50_000);
    expect(elapsedMs).toBeLessThan(5000);
  }, 30_000);
});
