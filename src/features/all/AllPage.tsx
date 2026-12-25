import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db } from '../../core/db';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Input } from '../../ui/Input';
import { CategoryManagerModal } from '../custom/CategoryManagerModal';
import { buildSearchIndex } from '../search/searchIndex';

export function AllPage() {
  const [manageOpen, setManageOpen] = useState(false);
  const [query, setQuery] = useState('');

  const data = useLiveQuery(async () => {
    const [categories, trackers, tracks, topics, entries] = await Promise.all([
      db.categories.filter((c) => c.deleted_at === null && !c.hidden).sortBy('sort'),
      db.trackers.filter((t) => t.deleted_at === null && !t.hidden).toArray(),
      db.tracks.filter((tr) => tr.deleted_at === null).toArray(),
      db.topics.filter((tp) => tp.deleted_at === null).toArray(),
      db.entries.filter((e) => e.deleted_at === null).toArray(),
    ]);
    const counts = new Map<string, number>();
    for (const t of trackers) {
      counts.set(t.category_id, (counts.get(t.category_id) ?? 0) + 1);
    }
    return { categories, trackers, tracks, topics, entries, counts };
  }, []);

  const searchIndex = useMemo(() => {
    if (!data) return null;
    return buildSearchIndex({
      categories: data.categories,
      trackers: data.trackers,
      tracks: data.tracks,
      topics: data.topics,
      entries: data.entries,
    });
  }, [data]);

  const searchResults = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed || !searchIndex) return [];
    return searchIndex.search(trimmed).slice(0, 20);
  }, [query, searchIndex]);

  return (
    <section aria-labelledby="all-heading" className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 id="all-heading" className="font-display text-2xl font-bold tracking-tight">
            All
          </h1>
          <p className="mt-1 text-sm text-muted">
            Browse categories or search trackers, tracks, topics, and entries.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setManageOpen(true)}>
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Manage</span>
        </Button>
      </div>

      <div className="relative sm:max-w-md">
        <Input
          type="search"
          aria-label="Search everything"
          placeholder="Search trackers, topics, expenses, notes..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {query.trim().length > 0 ? (
        <div className="space-y-2.5">
          <h2 className="font-display text-sm font-semibold text-muted">
            Search results ({searchResults.length})
          </h2>
          {searchResults.length === 0 ? (
            <EmptyState
              title="No matches"
              description={`Nothing matched "${query.trim()}".`}
            />
          ) : (
            <div className="space-y-2">
              {searchResults.map((hit) => (
                <Link key={hit.id} to={String(hit.href)} className="block no-underline">
                  <Card className="flex items-center justify-between gap-3 hover:border-accent/60 hover:bg-raised">
                    <div className="flex items-center gap-3 min-w-0">
                      <Search className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text">{String(hit.title)}</p>
                        <p className="text-xs text-muted">{String(hit.subtitle)}</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : !data ? (
        <p className="text-sm text-muted">Loading categories...</p>
      ) : data.categories.length === 0 ? (
        <EmptyState
          title="No categories"
          description="Create a category to start organizing trackers."
          action={
            <Button onClick={() => setManageOpen(true)}>Manage categories</Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.categories.map((cat) => {
            const count = data.counts.get(cat.id) ?? 0;
            return (
              <Link
                key={cat.id}
                to={`/category/${cat.id}`}
                className="block no-underline"
              >
                <Card className="flex min-h-16 items-center justify-between transition-colors duration-150 hover:border-accent/60 hover:bg-raised">
                  <div>
                    <h2 className="font-display text-base font-semibold text-text">
                      {cat.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted tabular-nums">
                      {count} {count === 1 ? 'tracker' : 'trackers'}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted" aria-hidden="true" />
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <CategoryManagerModal open={manageOpen} onClose={() => setManageOpen(false)} />
    </section>
  );
}
