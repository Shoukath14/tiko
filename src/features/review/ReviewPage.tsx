import { EmptyState } from '../../ui/EmptyState';

export function ReviewPage() {
  return (
    <section aria-labelledby="review-heading" className="space-y-6">
      <div>
        <h1 id="review-heading" className="font-display text-2xl font-bold tracking-tight">
          Review
        </h1>
        <p className="mt-1 text-sm text-muted">
          Weekly and monthly summaries, wins, and blockers.
        </p>
      </div>
      <EmptyState
        title="No reviews yet"
        description="Weekly and monthly reviews will be available in Phase 7."
      />
    </section>
  );
}
