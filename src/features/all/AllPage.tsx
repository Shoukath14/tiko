import { EmptyState } from '../../ui/EmptyState';

export function AllPage() {
  return (
    <section aria-labelledby="all-heading" className="space-y-6">
      <div>
        <h1 id="all-heading" className="font-display text-2xl font-bold tracking-tight">
          All
        </h1>
        <p className="mt-1 text-sm text-muted">
          Categories, trackers, tracks, and search.
        </p>
      </div>
      <EmptyState
        title="Categories coming soon"
        description="All 12 starter categories and custom trackers will live here."
      />
    </section>
  );
}
