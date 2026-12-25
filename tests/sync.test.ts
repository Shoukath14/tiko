import { afterEach, describe, expect, it } from 'vitest';
import { createCategory, createEntry, createTracker, updateEntry } from '../src/core/actions';
import { createDatabase, type TikoDB } from '../src/core/db';
import type { SyncColumns, SyncedTableName } from '../src/core/schema';
import {
  clearLocalUserData,
  runSync,
  type PullPageParams,
  type SyncTransport,
} from '../src/core/sync/engine';

const createdDbs: TikoDB[] = [];

function newTestDb(): TikoDB {
  const instance = createDatabase(`tiko-sync-${crypto.randomUUID()}`);
  createdDbs.push(instance);
  return instance;
}

afterEach(async () => {
  while (createdDbs.length > 0) {
    const db = createdDbs.pop();
    if (db) await db.delete();
  }
});

class InMemoryCloudTransport implements SyncTransport {
  private readonly store = new Map<SyncedTableName, Map<string, SyncColumns>>();
  private clock = 1000;
  public onBeforeUpsert?: (table: SyncedTableName, rows: SyncColumns[]) => Promise<void>;

  private nextServerTime(): string {
    this.clock += 1000;
    return new Date(Date.UTC(2026, 11, 23, 0, 0, 0) + this.clock).toISOString();
  }

  async pullPage({ table, sinceUpdatedAt, afterId, limit }: PullPageParams): Promise<unknown[]> {
    const tableMap = this.store.get(table);
    if (!tableMap) return [];

    const all = Array.from(tableMap.values()).sort((a, b) => {
      const ta = a.server_updated_at ?? '';
      const tb = b.server_updated_at ?? '';
      if (ta !== tb) return ta.localeCompare(tb);
      return a.id.localeCompare(b.id);
    });

    const filtered = all.filter((row) => {
      const ts = row.server_updated_at ?? '';
      if (!sinceUpdatedAt) return true;
      if (ts > sinceUpdatedAt) return true;
      if (ts === sinceUpdatedAt && afterId) {
        return row.id > afterId;
      }
      if (ts === sinceUpdatedAt && !afterId) return true;
      return false;
    });

    return filtered.slice(0, limit);
  }

  async upsertBatch(table: SyncedTableName, rows: SyncColumns[]): Promise<void> {
    if (this.onBeforeUpsert) {
      await this.onBeforeUpsert(table, rows);
    }
    let tableMap = this.store.get(table);
    if (!tableMap) {
      tableMap = new Map();
      this.store.set(table, tableMap);
    }
    for (const row of rows) {
      tableMap.set(`${row.user_id}:${row.id}`, {
        ...row,
        server_updated_at: this.nextServerTime(),
      });
    }
  }

  injectMalformedRow(table: SyncedTableName, row: unknown): void {
    let tableMap = this.store.get(table);
    if (!tableMap) {
      tableMap = new Map();
      this.store.set(table, tableMap);
    }
    // Intentionally storing an invalid row to test Zod validation on pull
    tableMap.set('bad-row', row as SyncColumns);
  }
}

const USER_ID = '11111111-1111-4111-8111-111111111111';

describe('Phase 3: Sync engine', () => {
  it('syncs offline changes across two devices and claims unowned records', async () => {
    const phone = newTestDb();
    const laptop = newTestDb();
    const cloud = new InMemoryCloudTransport();

    // Phone logs offline before sign-in
    const cat = await createCategory({ name: 'Daily', icon: 'sun', sort: 0 }, phone);
    const tracker = await createTracker({ category_id: cat.id, name: 'Habits', kind: 'check' }, phone);
    const habit = await createEntry(
      { tracker_id: tracker.id, local_date: '2026-12-23', data: { done: true } },
      phone,
    );

    // Phone signs in and syncs
    const phoneResult = await runSync(phone, cloud, USER_ID);
    expect(phoneResult.claimed).toBeGreaterThanOrEqual(3);
    expect(phoneResult.pushed).toBeGreaterThanOrEqual(3);
    expect(await phone.outbox.count()).toBe(0);

    // Laptop signs in and pulls phone's entry
    await runSync(laptop, cloud, USER_ID);
    const laptopEntry = await laptop.entries.get(habit.id);
    expect(laptopEntry?.user_id).toBe(USER_ID);
    expect(laptopEntry?.data).toEqual({ done: true });
  });

  it('never overwrites a local record that is still in the outbox', async () => {
    const phone = newTestDb();
    const laptop = newTestDb();
    const cloud = new InMemoryCloudTransport();

    const cat = await createCategory({ name: 'Money', icon: 'indian-rupee', sort: 0 }, phone);
    const tracker = await createTracker({ category_id: cat.id, name: 'Expenses', kind: 'money' }, phone);
    const entry = await createEntry(
      { tracker_id: tracker.id, local_date: '2026-12-23', data: { amount_paise: 10000 } },
      phone,
    );

    await runSync(phone, cloud, USER_ID);
    await runSync(laptop, cloud, USER_ID);

    // Phone updates and pushes 20000
    await updateEntry(entry.id, { data: { amount_paise: 20000 } }, phone);
    await runSync(phone, cloud, USER_ID);

    // Laptop edits offline to 35000 before pulling phone's 20000
    await updateEntry(entry.id, { data: { amount_paise: 35000 } }, laptop);
    await runSync(laptop, cloud, USER_ID);

    // Laptop's outbox edit (35000) was preserved during pull and pushed to cloud
    const laptopEntry = await laptop.entries.get(entry.id);
    expect(laptopEntry?.data).toEqual({ amount_paise: 35000 });

    // Phone pulls again and converges to 35000
    await runSync(phone, cloud, USER_ID);
    const phoneEntry = await phone.entries.get(entry.id);
    expect(phoneEntry?.data).toEqual({ amount_paise: 35000 });
  });

  it('keeps outbox entry if record is modified while a push is in progress', async () => {
    const device = newTestDb();
    const cloud = new InMemoryCloudTransport();

    const cat = await createCategory({ name: 'Daily', icon: 'sun', sort: 0 }, device);
    const tracker = await createTracker({ category_id: cat.id, name: 'Water', kind: 'number' }, device);
    const entry = await createEntry(
      { tracker_id: tracker.id, local_date: '2026-12-23', data: { value: 1 } },
      device,
    );

    let editedMidPush = false;
    cloud.onBeforeUpsert = async (table) => {
      if (table === 'entries' && !editedMidPush) {
        editedMidPush = true;
        // Ensure a newer timestamp than the outbox snapshot
        await new Promise((r) => setTimeout(r, 15));
        await updateEntry(entry.id, { data: { value: 2 } }, device);
      }
    };

    await runSync(device, cloud, USER_ID);

    // Because entry was edited while push was in flight, outbox must still retain entries:${entry.id}
    const remainingOutbox = await device.outbox.get(`entries:${entry.id}`);
    expect(remainingOutbox).toBeDefined();

    // Next sync pushes the updated value (2) and clears outbox
    await runSync(device, cloud, USER_ID);
    expect(await device.outbox.count()).toBe(0);

    const reader = newTestDb();
    await runSync(reader, cloud, USER_ID);
    const synced = await reader.entries.get(entry.id);
    expect(synced?.data).toEqual({ value: 2 });
  });

  it('rejects malformed synced rows via Zod validation', async () => {
    const device = newTestDb();
    const cloud = new InMemoryCloudTransport();

    cloud.injectMalformedRow('categories', {
      id: 'not-a-uuid',
      user_id: USER_ID,
      name: '',
      server_updated_at: '2026-12-23T00:00:00.000Z',
    });

    await expect(runSync(device, cloud, USER_ID)).rejects.toThrow();
  });

  it('clears user data on sign-out and re-seeds starter data', async () => {
    const device = newTestDb();
    const cloud = new InMemoryCloudTransport();

    const cat = await createCategory({ name: 'Custom', icon: 'star', sort: 0 }, device);
    await runSync(device, cloud, USER_ID);

    await clearLocalUserData(device);

    expect(await device.categories.get(cat.id)).toBeUndefined();
    expect(await device.categories.count()).toBe(12);
    expect(await device.outbox.count()).toBe(0);
  });
});
