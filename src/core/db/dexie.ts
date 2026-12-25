import Dexie, { type Table } from 'dexie';
import type {
  CategoryRecord,
  EntryRecord,
  GoalRecord,
  LinkRecord,
  PushSubscriptionRecord,
  ReminderRecord,
  SettingsRecord,
  SyncedTableName,
  TopicRecord,
  TrackerRecord,
  TrackRecord,
} from '../schema';

export interface OutboxRow {
  /** Composite key: `${table}:${record_id}` so repeated edits coalesce */
  key: string;
  table: SyncedTableName;
  record_id: string;
  changed_at: string;
}

export interface BlobRow {
  id: string;
  entry_id: string;
  field_id: string;
  blob: Blob;
  mime_type: string;
  created_at: string;
  uploaded: boolean;
}

export interface SyncStateRow {
  table: SyncedTableName;
  cursor_updated_at: string | null;
  cursor_id: string | null;
}

export class TikoDB extends Dexie {
  categories!: Table<CategoryRecord, string>;
  trackers!: Table<TrackerRecord, string>;
  tracks!: Table<TrackRecord, string>;
  topics!: Table<TopicRecord, string>;
  entries!: Table<EntryRecord, string>;
  goals!: Table<GoalRecord, string>;
  links!: Table<LinkRecord, string>;
  reminders!: Table<ReminderRecord, string>;
  push_subscriptions!: Table<PushSubscriptionRecord, string>;
  settings!: Table<SettingsRecord, string>;

  outbox!: Table<OutboxRow, string>;
  blobs!: Table<BlobRow, string>;
  sync_state!: Table<SyncStateRow, SyncedTableName>;

  constructor(name = 'tiko') {
    super(name);

    this.version(1).stores({
      categories: 'id, sort, hidden, deleted_at, [user_id+server_updated_at+id]',
      trackers: 'id, category_id, kind, hidden, deleted_at, [user_id+server_updated_at+id]',
      tracks: 'id, category_id, status, deleted_at, [user_id+server_updated_at+id]',
      topics: 'id, track_id, parent_id, status, sort, deleted_at, [user_id+server_updated_at+id]',
      entries:
        'id, tracker_id, track_id, topic_id, local_date, [tracker_id+local_date], deleted_at, [user_id+server_updated_at+id]',
      goals: 'id, track_id, active, deleted_at, [user_id+server_updated_at+id]',
      links: 'id, from_entry_id, to_entry_id, deleted_at, [user_id+server_updated_at+id]',
      reminders:
        'id, tracker_id, entry_id, next_fire_at, enabled, deleted_at, [user_id+server_updated_at+id]',
      push_subscriptions: 'id, endpoint, deleted_at, [user_id+server_updated_at+id]',
      settings: 'id, deleted_at, [user_id+server_updated_at+id]',

      outbox: 'key, table, record_id, changed_at',
      blobs: 'id, entry_id, uploaded',
      sync_state: 'table',
    });
  }
}

export function createDatabase(name: string): TikoDB {
  return new TikoDB(name);
}

export const db = new TikoDB();
