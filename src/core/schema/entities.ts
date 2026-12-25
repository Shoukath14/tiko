import { z } from 'zod';
import {
  accentPresetSchema,
  customFieldDefSchema,
  isoTimestampSchema,
  localDateSchema,
  syncColumnsSchema,
  trackerKindSchema,
  trackerScheduleSchema,
  uuidSchema,
  weekStartSchema,
} from './common';

export const categoryInputSchema = z.object({
  id: uuidSchema.optional(),
  name: z.string().trim().min(1, 'Category name is required').max(80),
  icon: z.string().trim().min(1).max(40).default('folder'),
  sort: z.number().int().min(0).default(0),
  hidden: z.boolean().default(false),
});
export const categorySchema = syncColumnsSchema.extend(categoryInputSchema.shape).extend({
  id: uuidSchema,
});

export const trackerInputSchema = z.object({
  id: uuidSchema.optional(),
  category_id: uuidSchema,
  name: z.string().trim().min(1, 'Tracker name is required').max(100),
  kind: trackerKindSchema,
  fields: z.array(customFieldDefSchema).default([]),
  schedule: trackerScheduleSchema.default(null),
  config: z.record(z.string(), z.unknown()).default({}),
  hidden: z.boolean().default(false),
});
export const trackerSchema = syncColumnsSchema.extend(trackerInputSchema.shape).extend({
  id: uuidSchema,
});

export const trackStatusSchema = z.enum(['active', 'paused', 'done', 'archived']);
export const trackInputSchema = z.object({
  id: uuidSchema.optional(),
  category_id: uuidSchema,
  name: z.string().trim().min(1, 'Track name is required').max(120),
  status: trackStatusSchema.default('active'),
  target_date: localDateSchema.nullable().default(null),
});
export const trackSchema = syncColumnsSchema.extend(trackInputSchema.shape).extend({
  id: uuidSchema,
});

export const topicStatusSchema = z.enum(['todo', 'doing', 'done', 'revise']);
export const topicInputSchema = z.object({
  id: uuidSchema.optional(),
  track_id: uuidSchema,
  parent_id: uuidSchema.nullable().default(null),
  name: z.string().trim().min(1, 'Topic name is required').max(160),
  status: topicStatusSchema.default('todo'),
  target_date: localDateSchema.nullable().default(null),
  est_hours: z.number().min(0).max(10000).nullable().default(null),
  sort: z.number().int().min(0).default(0),
});
export const topicSchema = syncColumnsSchema.extend(topicInputSchema.shape).extend({
  id: uuidSchema,
});

export const entryDataSchema = z.looseObject({
  custom: z.record(z.string(), z.unknown()).optional(),
});

export const entryInputSchema = z.object({
  id: uuidSchema.optional(),
  tracker_id: uuidSchema,
  track_id: uuidSchema.nullable().default(null),
  topic_id: uuidSchema.nullable().default(null),
  local_date: localDateSchema,
  occurred_at: isoTimestampSchema.optional(),
  data: entryDataSchema.default({}),
});
export const entrySchema = syncColumnsSchema.extend(entryInputSchema.shape).extend({
  id: uuidSchema,
  occurred_at: isoTimestampSchema,
});

export const goalPeriodSchema = z.enum(['day', 'week', 'month', 'year']);
export const goalMetricSchema = z.enum(['count', 'sum', 'days_met']);

export const goalInputSchema = z.object({
  id: uuidSchema.optional(),
  name: z.string().trim().min(1, 'Goal name is required').max(120),
  tracker_ids: z.array(uuidSchema).min(1, 'Select at least one tracker'),
  track_id: uuidSchema.nullable().default(null),
  period: goalPeriodSchema,
  metric: goalMetricSchema,
  field: z.string().trim().min(1).nullable().default(null),
  target: z.number().positive('Target must be positive'),
  active: z.boolean().default(true),
});
export const goalSchema = syncColumnsSchema.extend(goalInputSchema.shape).extend({
  id: uuidSchema,
});

export const linkInputSchema = z.object({
  id: uuidSchema.optional(),
  from_entry_id: uuidSchema,
  to_entry_id: uuidSchema,
  relation: z.string().trim().min(1).max(60),
});
export const linkSchema = syncColumnsSchema.extend(linkInputSchema.shape).extend({
  id: uuidSchema,
});

export const reminderRepeatSchema = z.enum(['none', 'daily', 'weekly', 'monthly']);
export const reminderInputSchema = z.object({
  id: uuidSchema.optional(),
  tracker_id: uuidSchema.nullable().default(null),
  entry_id: uuidSchema.nullable().default(null),
  title: z.string().trim().min(1, 'Reminder title is required').max(140),
  next_fire_at: isoTimestampSchema,
  repeat: reminderRepeatSchema.default('none'),
  timezone: z.string().trim().min(1).default('Asia/Kolkata'),
  enabled: z.boolean().default(true),
});
export const reminderSchema = syncColumnsSchema.extend(reminderInputSchema.shape).extend({
  id: uuidSchema,
});

export const pushSubscriptionInputSchema = z.object({
  id: uuidSchema.optional(),
  endpoint: z.string().url(),
  keys: z.record(z.string(), z.string()),
});
export const pushSubscriptionSchema = syncColumnsSchema
  .extend(pushSubscriptionInputSchema.shape)
  .extend({
    id: uuidSchema,
  });

export const settingsInputSchema = z.object({
  id: uuidSchema.optional(),
  accent: accentPresetSchema.default('mint'),
  week_start: weekStartSchema.default('monday'),
  currency: z.literal('INR').default('INR'),
  timezone: z.string().trim().min(1).default('Asia/Kolkata'),
});
export const settingsSchema = syncColumnsSchema.extend(settingsInputSchema.shape).extend({
  id: uuidSchema,
});

export type CategoryInput = z.input<typeof categoryInputSchema>;
export type CategoryRecord = z.infer<typeof categorySchema>;

export type TrackerInput = z.input<typeof trackerInputSchema>;
export type TrackerRecord = z.infer<typeof trackerSchema>;

export type TrackInput = z.input<typeof trackInputSchema>;
export type TrackRecord = z.infer<typeof trackSchema>;

export type TopicInput = z.input<typeof topicInputSchema>;
export type TopicRecord = z.infer<typeof topicSchema>;

export type EntryData = z.infer<typeof entryDataSchema>;
export type EntryInput = z.input<typeof entryInputSchema>;
export type EntryRecord = z.infer<typeof entrySchema>;

export type GoalInput = z.input<typeof goalInputSchema>;
export type GoalRecord = z.infer<typeof goalSchema>;

export type LinkInput = z.input<typeof linkInputSchema>;
export type LinkRecord = z.infer<typeof linkSchema>;

export type ReminderInput = z.input<typeof reminderInputSchema>;
export type ReminderRecord = z.infer<typeof reminderSchema>;

export type PushSubscriptionInput = z.input<typeof pushSubscriptionInputSchema>;
export type PushSubscriptionRecord = z.infer<typeof pushSubscriptionSchema>;

export type SettingsInput = z.input<typeof settingsInputSchema>;
export type SettingsRecord = z.infer<typeof settingsSchema>;
