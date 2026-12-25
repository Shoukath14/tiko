import type { Table } from 'dexie';
import type { z } from 'zod';
import { db, newId, type TikoDB } from '../db';
import type { SyncColumns, SyncedTableName } from '../schema';

export function nowIso(): string {
  return new Date().toISOString();
}

export async function getCurrentUserId(database: TikoDB): Promise<string | null> {
  const existingSettings = await database.settings.filter((row) => row.deleted_at === null).first();
  return existingSettings?.user_id ?? null;
}

export async function createRecord<TInput, TRecord extends SyncColumns>(
  database: TikoDB,
  tableName: SyncedTableName,
  table: Table<TRecord, string>,
  inputSchema: z.ZodType<TInput>,
  recordSchema: z.ZodType<TRecord>,
  rawInput: unknown,
  extraDefaults?: (parsed: TInput, now: string) => Partial<TRecord>,
): Promise<TRecord> {
  const parsed = inputSchema.parse(rawInput);
  const now = nowIso();
  const maybeId = (parsed as { id?: string }).id;
  const id = maybeId ?? newId();
  const userId = await getCurrentUserId(database);

  const candidate = {
    ...parsed,
    ...(extraDefaults ? extraDefaults(parsed, now) : {}),
    id,
    user_id: userId,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    server_updated_at: null,
  };

  const record = recordSchema.parse(candidate);

  await database.transaction('rw', table, database.outbox, async () => {
    await table.put(record);
    await database.outbox.put({
      key: `${tableName}:${record.id}`,
      table: tableName,
      record_id: record.id,
      changed_at: now,
    });
  });

  return record;
}

export async function updateRecord<TRecord extends SyncColumns>(
  database: TikoDB,
  tableName: SyncedTableName,
  table: Table<TRecord, string>,
  recordSchema: z.ZodType<TRecord>,
  id: string,
  patch: NoInfer<Partial<Omit<TRecord, keyof SyncColumns>>>,
): Promise<TRecord> {
  const existing = await table.get(id);
  if (!existing) {
    throw new Error(`${tableName} record ${id} not found`);
  }

  const now = nowIso();
  const record = recordSchema.parse({
    ...existing,
    ...patch,
    id: existing.id,
    created_at: existing.created_at,
    updated_at: now,
  });

  await database.transaction('rw', table, database.outbox, async () => {
    await table.put(record);
    await database.outbox.put({
      key: `${tableName}:${record.id}`,
      table: tableName,
      record_id: record.id,
      changed_at: now,
    });
  });

  return record;
}

export async function softDeleteRecord<TRecord extends SyncColumns>(
  database: TikoDB,
  tableName: SyncedTableName,
  table: Table<TRecord, string>,
  id: string,
): Promise<TRecord> {
  const existing = await table.get(id);
  if (!existing) {
    throw new Error(`${tableName} record ${id} not found`);
  }

  const now = nowIso();
  const updated: TRecord = {
    ...existing,
    deleted_at: now,
    updated_at: now,
  };

  await database.transaction('rw', table, database.outbox, async () => {
    await table.put(updated);
    await database.outbox.put({
      key: `${tableName}:${updated.id}`,
      table: tableName,
      record_id: updated.id,
      changed_at: now,
    });
  });

  return updated;
}

export async function restoreRecord<TRecord extends SyncColumns>(
  database: TikoDB,
  tableName: SyncedTableName,
  table: Table<TRecord, string>,
  id: string,
): Promise<TRecord> {
  const existing = await table.get(id);
  if (!existing) {
    throw new Error(`${tableName} record ${id} not found`);
  }

  const now = nowIso();
  const updated: TRecord = {
    ...existing,
    deleted_at: null,
    updated_at: now,
  };

  await database.transaction('rw', table, database.outbox, async () => {
    await table.put(updated);
    await database.outbox.put({
      key: `${tableName}:${updated.id}`,
      table: tableName,
      record_id: updated.id,
      changed_at: now,
    });
  });

  return updated;
}

export { db };
