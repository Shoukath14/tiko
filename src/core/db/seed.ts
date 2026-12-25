import {
  categorySchema,
  settingsSchema,
  trackerSchema,
  type CategoryRecord,
  type SettingsRecord,
  type TrackerRecord,
} from '../schema';
import {
  STARTER_CATEGORIES,
  type StarterCategoryTemplate,
  type StarterTrackerTemplate,
} from '../../packs/starters';
import { db, type TikoDB } from './dexie';
import { deterministicId } from './uuid';

export { STARTER_CATEGORIES, type StarterCategoryTemplate, type StarterTrackerTemplate };

export function starterCategoryId(categoryKey: string): string {
  return deterministicId(`category:${categoryKey}`);
}

export function starterTrackerId(categoryKey: string, trackerKey: string): string {
  return deterministicId(`tracker:${categoryKey}:${trackerKey}`);
}

/**
 * Seeds starter categories, starter trackers, and default settings with fixed IDs.
 * Any hidden or soft-deleted starter already present in IndexedDB is never recreated.
 */
export async function ensureStarterData(database: TikoDB = db): Promise<void> {
  const now = new Date().toISOString();

  const categoryRows: CategoryRecord[] = STARTER_CATEGORIES.map((cat) =>
    categorySchema.parse({
      id: starterCategoryId(cat.key),
      user_id: null,
      created_at: now,
      updated_at: now,
      deleted_at: null,
      server_updated_at: null,
      name: cat.name,
      icon: cat.icon,
      sort: cat.sort,
      hidden: false,
    }),
  );

  const trackerRows: TrackerRecord[] = STARTER_CATEGORIES.flatMap((cat) =>
    cat.trackers.map((tr) =>
      trackerSchema.parse({
        id: starterTrackerId(cat.key, tr.key),
        user_id: null,
        created_at: now,
        updated_at: now,
        deleted_at: null,
        server_updated_at: null,
        category_id: starterCategoryId(cat.key),
        name: tr.name,
        kind: tr.kind,
        fields: [],
        schedule: null,
        config: tr.config ?? {},
        hidden: false,
      }),
    ),
  );

  const defaultSettingsId = deterministicId('settings:default');
  const detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  const defaultSettings: SettingsRecord = settingsSchema.parse({
    id: defaultSettingsId,
    user_id: null,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    server_updated_at: null,
    accent: 'mint',
    week_start: 'monday',
    currency: 'INR',
    timezone: detectedTz,
  });

  await database.transaction(
    'rw',
    database.categories,
    database.trackers,
    database.settings,
    async () => {
      const existingCats = await database.categories.bulkGet(categoryRows.map((c) => c.id));
      const missingCats = categoryRows.filter((_, i) => existingCats[i] === undefined);
      if (missingCats.length > 0) {
        await database.categories.bulkAdd(missingCats);
      }

      const existingTrackers = await database.trackers.bulkGet(trackerRows.map((t) => t.id));
      const missingTrackers = trackerRows.filter((_, i) => existingTrackers[i] === undefined);
      if (missingTrackers.length > 0) {
        await database.trackers.bulkAdd(missingTrackers);
      }

      const settingsCount = await database.settings.count();
      if (settingsCount === 0) {
        await database.settings.add(defaultSettings);
      }
    },
  );
}
