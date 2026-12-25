import { db, deterministicId, type TikoDB } from '../db';
import {
  categoryInputSchema,
  categorySchema,
  entryInputSchema,
  entrySchema,
  goalInputSchema,
  goalSchema,
  linkInputSchema,
  linkSchema,
  pushSubscriptionInputSchema,
  pushSubscriptionSchema,
  reminderInputSchema,
  reminderSchema,
  settingsInputSchema,
  settingsSchema,
  topicInputSchema,
  topicSchema,
  trackerInputSchema,
  trackerSchema,
  trackInputSchema,
  trackSchema,
  type CategoryInput,
  type CategoryRecord,
  type EntryInput,
  type EntryRecord,
  type GoalInput,
  type GoalRecord,
  type LinkInput,
  type LinkRecord,
  type PushSubscriptionInput,
  type PushSubscriptionRecord,
  type ReminderInput,
  type ReminderRecord,
  type SettingsInput,
  type SettingsRecord,
  type TopicInput,
  type TopicRecord,
  type TrackerInput,
  type TrackerRecord,
  type TrackInput,
  type TrackRecord,
} from '../schema';
import {
  createRecord,
  restoreRecord,
  softDeleteRecord,
  updateRecord,
} from './crud';

export const DEFAULT_SETTINGS_ID = deterministicId('settings:default');

// Categories
export function createCategory(input: CategoryInput, database: TikoDB = db): Promise<CategoryRecord> {
  return createRecord(database, 'categories', database.categories, categoryInputSchema, categorySchema, input);
}
export function updateCategory(
  id: string,
  patch: Partial<Omit<CategoryInput, 'id'>>,
  database: TikoDB = db,
): Promise<CategoryRecord> {
  return updateRecord(database, 'categories', database.categories, categorySchema, id, patch);
}
export function deleteCategory(id: string, database: TikoDB = db): Promise<CategoryRecord> {
  return softDeleteRecord(database, 'categories', database.categories, id);
}
export function restoreCategory(id: string, database: TikoDB = db): Promise<CategoryRecord> {
  return restoreRecord(database, 'categories', database.categories, id);
}

// Trackers
export function createTracker(input: TrackerInput, database: TikoDB = db): Promise<TrackerRecord> {
  return createRecord(database, 'trackers', database.trackers, trackerInputSchema, trackerSchema, input);
}
export async function updateTracker(
  id: string,
  patch: Partial<Omit<TrackerInput, 'id'>>,
  database: TikoDB = db,
): Promise<TrackerRecord> {
  if (patch.fields) {
    const existing = await database.trackers.get(id);
    if (!existing) {
      throw new Error(`trackers record ${id} not found`);
    }
    const existingMap = new Map(existing.fields.map((f) => [f.id, f]));
    const hasChangedType = patch.fields.some((f) => {
      const prev = existingMap.get(f.id);
      return prev !== undefined && prev.type !== f.type;
    });
    if (hasChangedType) {
      const entryCount = await database.entries.where('tracker_id').equals(id).count();
      if (entryCount > 0) {
        throw new Error('Cannot change a field type once the tracker has entries');
      }
    }
  }
  return updateRecord(database, 'trackers', database.trackers, trackerSchema, id, patch);
}
export function deleteTracker(id: string, database: TikoDB = db): Promise<TrackerRecord> {
  return softDeleteRecord(database, 'trackers', database.trackers, id);
}
export function restoreTracker(id: string, database: TikoDB = db): Promise<TrackerRecord> {
  return restoreRecord(database, 'trackers', database.trackers, id);
}

// Tracks
export function createTrack(input: TrackInput, database: TikoDB = db): Promise<TrackRecord> {
  return createRecord(database, 'tracks', database.tracks, trackInputSchema, trackSchema, input);
}
export function updateTrack(
  id: string,
  patch: Partial<Omit<TrackInput, 'id'>>,
  database: TikoDB = db,
): Promise<TrackRecord> {
  return updateRecord(database, 'tracks', database.tracks, trackSchema, id, patch);
}
export function deleteTrack(id: string, database: TikoDB = db): Promise<TrackRecord> {
  return softDeleteRecord(database, 'tracks', database.tracks, id);
}
export function restoreTrack(id: string, database: TikoDB = db): Promise<TrackRecord> {
  return restoreRecord(database, 'tracks', database.tracks, id);
}

// Topics
export function createTopic(input: TopicInput, database: TikoDB = db): Promise<TopicRecord> {
  return createRecord(database, 'topics', database.topics, topicInputSchema, topicSchema, input);
}
export function updateTopic(
  id: string,
  patch: Partial<Omit<TopicInput, 'id'>>,
  database: TikoDB = db,
): Promise<TopicRecord> {
  return updateRecord(database, 'topics', database.topics, topicSchema, id, patch);
}
export function deleteTopic(id: string, database: TikoDB = db): Promise<TopicRecord> {
  return softDeleteRecord(database, 'topics', database.topics, id);
}
export function restoreTopic(id: string, database: TikoDB = db): Promise<TopicRecord> {
  return restoreRecord(database, 'topics', database.topics, id);
}

// Entries
export function createEntry(input: EntryInput, database: TikoDB = db): Promise<EntryRecord> {
  return createRecord(
    database,
    'entries',
    database.entries,
    entryInputSchema,
    entrySchema,
    input,
    (parsed, now) => ({
      occurred_at: parsed.occurred_at ?? now,
    }),
  );
}
export function updateEntry(
  id: string,
  patch: Partial<Omit<EntryInput, 'id'>>,
  database: TikoDB = db,
): Promise<EntryRecord> {
  return updateRecord(database, 'entries', database.entries, entrySchema, id, patch);
}
export function deleteEntry(id: string, database: TikoDB = db): Promise<EntryRecord> {
  return softDeleteRecord(database, 'entries', database.entries, id);
}
export function restoreEntry(id: string, database: TikoDB = db): Promise<EntryRecord> {
  return restoreRecord(database, 'entries', database.entries, id);
}

// Goals
export function createGoal(input: GoalInput, database: TikoDB = db): Promise<GoalRecord> {
  return createRecord(database, 'goals', database.goals, goalInputSchema, goalSchema, input);
}
export function updateGoal(
  id: string,
  patch: Partial<Omit<GoalInput, 'id'>>,
  database: TikoDB = db,
): Promise<GoalRecord> {
  return updateRecord(database, 'goals', database.goals, goalSchema, id, patch);
}
export function deleteGoal(id: string, database: TikoDB = db): Promise<GoalRecord> {
  return softDeleteRecord(database, 'goals', database.goals, id);
}
export function restoreGoal(id: string, database: TikoDB = db): Promise<GoalRecord> {
  return restoreRecord(database, 'goals', database.goals, id);
}

// Links
export function createLink(input: LinkInput, database: TikoDB = db): Promise<LinkRecord> {
  return createRecord(database, 'links', database.links, linkInputSchema, linkSchema, input);
}
export function deleteLink(id: string, database: TikoDB = db): Promise<LinkRecord> {
  return softDeleteRecord(database, 'links', database.links, id);
}
export function restoreLink(id: string, database: TikoDB = db): Promise<LinkRecord> {
  return restoreRecord(database, 'links', database.links, id);
}

// Reminders
export function createReminder(input: ReminderInput, database: TikoDB = db): Promise<ReminderRecord> {
  return createRecord(database, 'reminders', database.reminders, reminderInputSchema, reminderSchema, input);
}
export function updateReminder(
  id: string,
  patch: Partial<Omit<ReminderInput, 'id'>>,
  database: TikoDB = db,
): Promise<ReminderRecord> {
  return updateRecord(database, 'reminders', database.reminders, reminderSchema, id, patch);
}
export function deleteReminder(id: string, database: TikoDB = db): Promise<ReminderRecord> {
  return softDeleteRecord(database, 'reminders', database.reminders, id);
}
export function restoreReminder(id: string, database: TikoDB = db): Promise<ReminderRecord> {
  return restoreRecord(database, 'reminders', database.reminders, id);
}

// Push subscriptions
export async function savePushSubscription(
  input: PushSubscriptionInput,
  database: TikoDB = db,
): Promise<PushSubscriptionRecord> {
  const existing = await database.push_subscriptions
    .where('endpoint')
    .equals(input.endpoint)
    .first();

  if (existing) {
    return updateRecord(
      database,
      'push_subscriptions',
      database.push_subscriptions,
      pushSubscriptionSchema,
      existing.id,
      { keys: input.keys },
    );
  }

  return createRecord(
    database,
    'push_subscriptions',
    database.push_subscriptions,
    pushSubscriptionInputSchema,
    pushSubscriptionSchema,
    input,
  );
}

// Settings
export async function updateSettings(
  patch: Partial<Omit<SettingsInput, 'id' | 'currency'>>,
  database: TikoDB = db,
): Promise<SettingsRecord> {
  const existing = await database.settings.filter((s) => s.deleted_at === null).first();
  if (existing) {
    return updateRecord(database, 'settings', database.settings, settingsSchema, existing.id, {
      ...patch,
      currency: 'INR',
    });
  }

  const parsed = settingsInputSchema.parse({
    ...patch,
    id: DEFAULT_SETTINGS_ID,
    currency: 'INR',
  });

  return createRecord(
    database,
    'settings',
    database.settings,
    settingsInputSchema,
    settingsSchema,
    parsed,
  );
}
