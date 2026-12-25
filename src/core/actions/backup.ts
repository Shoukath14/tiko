import type { SupabaseClient } from '@supabase/supabase-js';
import type { Table } from 'dexie';
import { z } from 'zod';
import { db, type TikoDB } from '../db';
import {
  categorySchema,
  entrySchema,
  goalSchema,
  linkSchema,
  reminderSchema,
  settingsSchema,
  topicSchema,
  trackerSchema,
  trackSchema,
  type EntryRecord,
  type SyncColumns,
  type SyncedTableName,
  type TrackerRecord,
} from '../schema';
import { clearLocalUserData, SYNC_TABLES_ORDERED } from '../sync/engine';
import { getCurrentUserId, nowIso } from './crud';

export const backupPayloadSchema = z.object({
  version: z.literal(1),
  exported_at: z.string().min(1),
  includes_photos: z.literal(false),
  data: z.object({
    categories: z.array(categorySchema),
    trackers: z.array(trackerSchema),
    tracks: z.array(trackSchema),
    topics: z.array(topicSchema),
    entries: z.array(entrySchema),
    goals: z.array(goalSchema),
    links: z.array(linkSchema),
    reminders: z.array(reminderSchema),
    settings: z.array(settingsSchema),
  }),
});

export type BackupPayload = z.infer<typeof backupPayloadSchema>;

export interface ImportPreviewCounts {
  categories: number;
  trackers: number;
  tracks: number;
  topics: number;
  entries: number;
  goals: number;
  links: number;
  reminders: number;
  settings: number;
}

export async function exportAllJson(database: TikoDB = db): Promise<BackupPayload> {
  const [categories, trackers, tracks, topics, entries, goals, links, reminders, settings] =
    await Promise.all([
      database.categories.toArray(),
      database.trackers.toArray(),
      database.tracks.toArray(),
      database.topics.toArray(),
      database.entries.toArray(),
      database.goals.toArray(),
      database.links.toArray(),
      database.reminders.toArray(),
      database.settings.toArray(),
    ]);

  return {
    version: 1,
    exported_at: nowIso(),
    includes_photos: false,
    data: {
      categories,
      trackers,
      tracks,
      topics,
      entries,
      goals,
      links,
      reminders,
      settings,
    },
  };
}

function escapeCsvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function exportTrackerCsv(tracker: TrackerRecord, entries: EntryRecord[]): string {
  const active = entries
    .filter((e) => e.tracker_id === tracker.id && e.deleted_at === null)
    .sort((a, b) => a.local_date.localeCompare(b.local_date));

  const header = ['id', 'local_date', 'occurred_at', 'track_id', 'topic_id', 'data_json'].join(',');
  const rows = active.map((e) =>
    [
      escapeCsvCell(e.id),
      escapeCsvCell(e.local_date),
      escapeCsvCell(e.occurred_at),
      escapeCsvCell(e.track_id),
      escapeCsvCell(e.topic_id),
      escapeCsvCell(JSON.stringify(e.data)),
    ].join(','),
  );

  return [header, ...rows].join('\n');
}

export function previewJsonImport(rawText: string):
  | { valid: true; payload: BackupPayload; counts: ImportPreviewCounts }
  | { valid: false; error: string } {
  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'Invalid JSON file' };
  }

  const parsed = backupPayloadSchema.safeParse(json);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      valid: false,
      error: first ? `${first.path.join('.')}: ${first.message}` : 'Invalid backup format',
    };
  }

  const d = parsed.data.data;
  return {
    valid: true,
    payload: parsed.data,
    counts: {
      categories: d.categories.length,
      trackers: d.trackers.length,
      tracks: d.tracks.length,
      topics: d.topics.length,
      entries: d.entries.length,
      goals: d.goals.length,
      links: d.links.length,
      reminders: d.reminders.length,
      settings: d.settings.length,
    },
  };
}

export async function applyJsonImport(
  payload: BackupPayload,
  database: TikoDB = db,
): Promise<number> {
  const userId = await getCurrentUserId(database);
  const now = nowIso();
  let mergedCount = 0;

  const tableEntries: [SyncedTableName, SyncColumns[]][] = [
    ['settings', payload.data.settings],
    ['categories', payload.data.categories],
    ['trackers', payload.data.trackers],
    ['tracks', payload.data.tracks],
    ['topics', payload.data.topics],
    ['entries', payload.data.entries],
    ['links', payload.data.links],
    ['goals', payload.data.goals],
    ['reminders', payload.data.reminders],
  ];

  const dexieTables = [
    database.settings,
    database.categories,
    database.trackers,
    database.tracks,
    database.topics,
    database.entries,
    database.links,
    database.goals,
    database.reminders,
    database.outbox,
  ];

  await database.transaction('rw', dexieTables, async () => {
    for (const [tableName, rows] of tableEntries) {
      const table = database[tableName] as unknown as Table<SyncColumns, string>;
      for (const row of rows) {
        const existing = await table.get(row.id);
        if (existing && existing.updated_at > row.updated_at) {
          continue;
        }
        const normalized: SyncColumns = {
          ...row,
          user_id: userId,
          server_updated_at: null,
        };
        await table.put(normalized);
        await database.outbox.put({
          key: `${tableName}:${row.id}`,
          table: tableName,
          record_id: row.id,
          changed_at: now,
        });
        mergedCount += 1;
      }
    }
  });

  return mergedCount;
}

export async function deleteAllMyData(params: {
  database?: TikoDB;
  supabase?: SupabaseClient | null;
  userId?: string | null;
}): Promise<void> {
  const database = params.database ?? db;
  const { supabase, userId } = params;

  if (supabase && userId) {
    // Delete child tables before parents
    const reverseOrder = [...SYNC_TABLES_ORDERED].reverse();
    for (const table of reverseOrder) {
      const { error } = await supabase.from(table).delete().eq('user_id', userId);
      if (error) {
        throw new Error(`Failed to delete cloud ${table}: ${error.message}`);
      }
    }

    const { data: files } = await supabase.storage.from('photos').list(userId);
    if (files && files.length > 0) {
      const paths = files.map((f) => `${userId}/${f.name}`);
      await supabase.storage.from('photos').remove(paths);
    }
  }

  await clearLocalUserData(database);
}
