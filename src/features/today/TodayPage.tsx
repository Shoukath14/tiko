import { EmptyState } from '../../ui/EmptyState';

export function TodayPage() {
  return (
    <section aria-labelledby="today-heading" className="space-y-6">
      <div>
        <h1 id="today-heading" className="font-display text-2xl font-bold tracking-tight">
          Today
        </h1>
        <p className="mt-1 text-sm text-muted">
          Goal rings, top priorities, due items, and today&apos;s habits.
        </p>
      </div>
      <EmptyState
        title="Ready for Phase 1"
        description="Your local database, starter trackers, and daily view will appear here."
      />
    </section>
  );
}
