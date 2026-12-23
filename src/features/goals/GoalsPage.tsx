import { EmptyState } from '../../ui/EmptyState';

export function GoalsPage() {
  return (
    <section aria-labelledby="goals-heading" className="space-y-6">
      <div>
        <h1 id="goals-heading" className="font-display text-2xl font-bold tracking-tight">
          Goals
        </h1>
        <p className="mt-1 text-sm text-muted">
          Targets, progress, and expected pace.
        </p>
      </div>
      <EmptyState
        title="No goals yet"
        description="Goal tracking and expected pace calculations will arrive in Phase 6."
      />
    </section>
  );
}
