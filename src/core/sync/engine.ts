import type { SupabaseClient } from '@supabase/supabase-js';
import type { Table } from 'dexie';
import type { z } from 'zod';
import { db, ensureStarterData, type OutboxRow, type TikoDB } from '../db';
import {
  categorySchema,
  entrySchema,
  goalSchema,
  linkSchema,
  pushSubscriptionSchema,
  reminderSchema,
  settingsSchema,
  topicSchema,
  trackerSchema,
  trackSchema,
  type SyncColumns,
  type SyncedTableName,
} from '../schema';

export const SYNC_TABLES_ORDERED: SyncedTableName[] = [
  'settings',
  'categories',
  'trackers',
  'tracks',
  'topics',
  'entries',
  'links',
  'goals',
  'reminders',
  'push_subscriptions',
];

const TABLE_SCHEMAS: Record<SyncedTableName, z.ZodType<SyncColumns>> = {
  categories: categorySchema,
  trackers: trackerSchema,
  tracks: trackSchema,
  topics: topicSchema,
  entries: entrySchema,
  goals: goalSchema,
  links: linkSchema,
  reminders: reminderSchema,
  push_subscriptions: pushSubscriptionSchema,
  settings: settingsSchema,
};

function getDexieTable(database: TikoDB, table: SyncedTableName): Table<SyncColumns, string> {
  return database[table] as unknown as Table<SyncColumns, string>;
}

export interface PullPageParams {
  table: SyncedTableName;
  sinceUpdatedAt: string | null;
  afterId: string | null;
  limit: number;
}

export interface SyncTransport {
  pullPage: (params: PullPageParams) => Promise<unknown[]>;
  upsertBatch: (table: SyncedTableName, rows: SyncColumns[]) => Promise<void>;
}

const PAGE_SIZE = 500;
const PUSH_BATCH_SIZE = 100;
const OVERLAP_MS = 60_000;

function subtractOverlap(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  return new Date(ms - OVERLAP_MS).toISOString();
}

export class SupabaseSyncTransport implements SyncTransport {
  private readonly client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  async pullPage({ table, sinceUpdatedAt, afterId, limit }: PullPageParams): Promise<unknown[]> {
    let query = this.client
      .from(table)
      .select('*')
      .order('server_updated_at', { ascending: true })
      .order('id', { ascending: true })
      .limit(limit);

    if (sinceUpdatedAt) {
      if (afterId) {
        query = query.or(
          `server_updated_at.gt.${sinceUpdatedAt},and(server_updated_at.eq.${sinceUpdatedAt},id.gt.${afterId})`,
        );
      } else {
        query = query.gte('server_updated_at', sinceUpdatedAt);
      }
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Pull failed for ${table}: ${error.message}`);
    }
    return data ?? [];
  }

  async upsertBatch(table: SyncedTableName, rows: SyncColumns[]): Promise<void> {
    if (rows.length === 0) return;
    const payload = rows.map((row) => {
      const copy = { ...row } as Record<string, unknown>;
      delete copy.server_updated_at;
      return copy;
    });
    const { error } = await this.client.from(table).upsert(payload, {
      onConflict: 'user_id,id',
    });
    if (error) {
      throw new Error(`Push failed for ${table}: ${error.message}`);
    }
  }
}

export async function pullTable(
  database: TikoDB,
  transport: SyncTransport,
  table: SyncedTableName,
): Promise<number> {
  const state = await database.sync_state.get(table);
  const schema = TABLE_SCHEMAS[table];
  const dexieTable = getDexieTable(database, table);

  let sinceUpdatedAt = state?.cursor_updated_at ? subtractOverlap(state.cursor_updated_at) : null;
  let afterId: string | null = null;
  let totalPulled = 0;

  while (true) {
    const rawRows = await transport.pullPage({
      table,
      sinceUpdatedAt,
      afterId,
      limit: PAGE_SIZE,
    });
    if (rawRows.length === 0) break;

    const validatedRows = rawRows.map((raw) => schema.parse(raw));
    const lastRow = validatedRows[validatedRows.length - 1];
    if (!lastRow) break;

    await database.transaction('rw', dexieTable, database.outbox, database.sync_state, async () => {
      for (const row of validatedRows) {
        const pendingOutbox = await database.outbox.get(`${table}:${row.id}`);
        if (!pendingOutbox) {
          await dexieTable.put(row);
        }
      }

      if (lastRow.server_updated_at) {
        await database.sync_state.put({
          table,
          cursor_updated_at: lastRow.server_updated_at,
          cursor_id: lastRow.id,
        });
      }
    });

    totalPulled += validatedRows.length;
    if (rawRows.length < PAGE_SIZE) break;

    sinceUpdatedAt = lastRow.server_updated_at;
    afterId = lastRow.id;
  }

  return totalPulled;
}

/**
 * Claims any local records with user_id === null for the newly signed-in user
 * and queues them in the outbox so they upload on the push pass.
 */
export async function claimUnownedLocalRecords(
  database: TikoDB,
  userId: string,
): Promise<number> {
  const now = new Date().toISOString();
  let claimedCount = 0;

  for (const table of SYNC_TABLES_ORDERED) {
    const dexieTable = getDexieTable(database, table);
    await database.transaction('rw', dexieTable, database.outbox, async () => {
      const unowned = await dexieTable.filter((r) => r.user_id === null).toArray();
      for (const row of unowned) {
        await dexieTable.put({
          ...row,
          user_id: userId,
        });
        const key = `${table}:${row.id}`;
        const existingOutbox = await database.outbox.get(key);
        if (!existingOutbox) {
          await database.outbox.put({
            key,
            table,
            record_id: row.id,
            changed_at: now,
          });
        }
        claimedCount += 1;
      }
    });
  }

  return claimedCount;
}

export async function pushOutbox(
  database: TikoDB,
  transport: SyncTransport,
  userId: string,
): Promise<number> {
  const allOutbox = await database.outbox.toArray();
  if (allOutbox.length === 0) return 0;

  const byTable = new Map<SyncedTableName, OutboxRow[]>();
  for (const item of allOutbox) {
    const list = byTable.get(item.table) ?? [];
    list.push(item);
    byTable.set(item.table, list);
  }

  let pushedCount = 0;

  for (const table of SYNC_TABLES_ORDERED) {
    const items = byTable.get(table);
    if (!items || items.length === 0) continue;

    const dexieTable = getDexieTable(database, table);
    const schema = TABLE_SCHEMAS[table];

    for (let i = 0; i < items.length; i += PUSH_BATCH_SIZE) {
      const batch = items.slice(i, i + PUSH_BATCH_SIZE);
      const records = await dexieTable.bulkGet(batch.map((b) => b.record_id));

      const toUpsert: SyncColumns[] = [];
      for (const record of records) {
        if (!record) continue;
        const normalized = schema.parse({
          ...record,
          user_id: userId,
        });
        toUpsert.push(normalized);
      }

      if (toUpsert.length > 0) {
        await transport.upsertBatch(table, toUpsert);
        pushedCount += toUpsert.length;
      }

      // Only remove outbox rows whose changed_at has not advanced while the push was in flight.
      await database.transaction('rw', database.outbox, async () => {
        for (const item of batch) {
          const current = await database.outbox.get(item.key);
          if (current && current.changed_at === item.changed_at) {
            await database.outbox.delete(item.key);
          }
        }
      });
    }
  }

  return pushedCount;
}

export interface SyncRunResult {
  pulled: number;
  claimed: number;
  pushed: number;
}

export async function runSync(
  database: TikoDB,
  transport: SyncTransport,
  userId: string,
): Promise<SyncRunResult> {
  let pulled = 0;
  for (const table of SYNC_TABLES_ORDERED) {
    pulled += await pullTable(database, transport, table);
  }

  const claimed = await claimUnownedLocalRecords(database, userId);
  const pushed = await pushOutbox(database, transport, userId);

  return { pulled, claimed, pushed };
}

export async function clearLocalUserData(database: TikoDB = db): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.categories,
      database.trackers,
      database.tracks,
      database.topics,
      database.entries,
      database.goals,
      database.links,
      database.reminders,
      database.push_subscriptions,
      database.settings,
      database.outbox,
      database.blobs,
      database.sync_state,
    ],
    async () => {
      await Promise.all([
        database.categories.clear(),
        database.trackers.clear(),
        database.tracks.clear(),
        database.topics.clear(),
        database.entries.clear(),
        database.goals.clear(),
        database.links.clear(),
        database.reminders.clear(),
        database.push_subscriptions.clear(),
        database.settings.clear(),
        database.outbox.clear(),
        database.blobs.clear(),
        database.sync_state.clear(),
      ]);
    },
  );
  await ensureStarterData(database);
}
