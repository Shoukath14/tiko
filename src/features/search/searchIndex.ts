import MiniSearch from 'minisearch';
import type {
  CategoryRecord,
  EntryRecord,
  TopicRecord,
  TrackerRecord,
  TrackRecord,
} from '../../core/schema';
import { getKindModule } from '../../kinds/registry';

export interface SearchDoc {
  id: string;
  docType: 'category' | 'tracker' | 'track' | 'topic' | 'entry';
  title: string;
  subtitle: string;
  href: string;
  body: string;
}

export function buildSearchIndex(params: {
  categories: CategoryRecord[];
  trackers: TrackerRecord[];
  tracks: TrackRecord[];
  topics: TopicRecord[];
  entries: EntryRecord[];
}): MiniSearch<SearchDoc> {
  const mini = new MiniSearch<SearchDoc>({
    fields: ['title', 'subtitle', 'body'],
    storeFields: ['docType', 'title', 'subtitle', 'href'],
    searchOptions: {
      prefix: true,
      fuzzy: 0.2,
    },
  });

  const trackerMap = new Map(params.trackers.map((t) => [t.id, t]));
  const docs: SearchDoc[] = [];

  for (const c of params.categories) {
    if (c.deleted_at !== null || c.hidden) continue;
    docs.push({
      id: `cat:${c.id}`,
      docType: 'category',
      title: c.name,
      subtitle: 'Category',
      href: `/category/${c.id}`,
      body: c.name,
    });
  }

  for (const t of params.trackers) {
    if (t.deleted_at !== null || t.hidden) continue;
    docs.push({
      id: `tr:${t.id}`,
      docType: 'tracker',
      title: t.name,
      subtitle: `Tracker · ${t.kind}`,
      href: `/tracker/${t.id}`,
      body: `${t.name} ${t.kind}`,
    });
  }

  for (const tr of params.tracks) {
    if (tr.deleted_at !== null) continue;
    docs.push({
      id: `track:${tr.id}`,
      docType: 'track',
      title: tr.name,
      subtitle: 'Track',
      href: `/track/${tr.id}`,
      body: tr.name,
    });
  }

  for (const tp of params.topics) {
    if (tp.deleted_at !== null) continue;
    docs.push({
      id: `topic:${tp.id}`,
      docType: 'topic',
      title: tp.name,
      subtitle: `Topic · ${tp.status}`,
      href: `/track/${tp.track_id}`,
      body: tp.name,
    });
  }

  for (const e of params.entries) {
    if (e.deleted_at !== null) continue;
    const tracker = trackerMap.get(e.tracker_id);
    if (!tracker) continue;
    const mod = getKindModule(tracker.kind);
    const customText =
      e.data.custom && typeof e.data.custom === 'object'
        ? Object.values(e.data.custom).map(String).join(' ')
        : '';
    const text = `${mod ? mod.getSearchText(e) : ''} ${customText}`.trim();
    if (!text) continue;
    docs.push({
      id: `entry:${e.id}`,
      docType: 'entry',
      title: text,
      subtitle: `${tracker.name} · ${e.local_date}`,
      href: `/tracker/${tracker.id}`,
      body: `${tracker.name} ${e.local_date} ${text}`,
    });
  }

  mini.addAll(docs);
  return mini;
}
