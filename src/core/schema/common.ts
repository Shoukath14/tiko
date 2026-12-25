import { z } from 'zod';

export const uuidSchema = z.uuid();
export const isoTimestampSchema = z.string().min(1);
export const localDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const syncColumnsSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema.nullable(),
  created_at: isoTimestampSchema,
  updated_at: isoTimestampSchema,
  deleted_at: isoTimestampSchema.nullable(),
  server_updated_at: isoTimestampSchema.nullable(),
});

export const trackerKindSchema = z.enum([
  'check',
  'number',
  'scale',
  'duration',
  'money',
  'progress',
  'sets',
  'date',
  'list',
]);

export const customFieldTypeSchema = z.enum([
  'text',
  'long_text',
  'number',
  'money',
  'date',
  'time',
  'checkbox',
  'choice',
  'rating',
  'link',
  'image',
]);

export const customFieldDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  type: customFieldTypeSchema,
  options: z.array(z.string().min(1)).optional(),
  unit: z.string().max(24).optional(),
  required: z.boolean().optional(),
  hidden: z.boolean().optional(),
});

export const trackerScheduleSchema = z
  .object({
    /** 0 = Sunday .. 6 = Saturday */
    days: z.array(z.number().int().min(0).max(6)).optional(),
    target_per_week: z.number().int().min(1).max(7).optional(),
  })
  .nullable();

export const accentPresetSchema = z.enum(['mint', 'blue', 'violet', 'amber']);
export const weekStartSchema = z.enum(['monday', 'sunday', 'saturday']);

export const syncedTableNameSchema = z.enum([
  'categories',
  'trackers',
  'tracks',
  'topics',
  'entries',
  'goals',
  'links',
  'reminders',
  'push_subscriptions',
  'settings',
]);

export type TrackerKind = z.infer<typeof trackerKindSchema>;
export type CustomFieldType = z.infer<typeof customFieldTypeSchema>;
export type CustomFieldDef = z.infer<typeof customFieldDefSchema>;
export type TrackerSchedule = z.infer<typeof trackerScheduleSchema>;
export type AccentPreset = z.infer<typeof accentPresetSchema>;
export type WeekStart = z.infer<typeof weekStartSchema>;
export type SyncedTableName = z.infer<typeof syncedTableNameSchema>;
export type SyncColumns = z.infer<typeof syncColumnsSchema>;
