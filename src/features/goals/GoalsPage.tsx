import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { deleteGoal, restoreGoal } from '../../core/actions';
import { todayLocalDate } from '../../core/calc/dates';
import { evaluateGoal, type GoalEvaluation } from '../../core/calc/goals';
import { db } from '../../core/db';
import type { GoalRecord } from '../../core/schema';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { ProgressRing } from '../../ui/ProgressRing';
import { useToast } from '../../ui/Toast';
import { GoalModal } from './GoalModal';

const PACE_LABELS: Record<GoalEvaluation['paceStatus'], string> = {
  completed: 'Completed',
  ahead: 'Ahead of pace',
  on_pace: 'On pace',
  behind: 'Behind pace',
};

const PACE_STYLES: Record<GoalEvaluation['paceStatus'], string> = {
  completed: 'border-accent/40 bg-accent/15 text-accent',
  ahead: 'border-accent/40 bg-accent/15 text-accent',
  on_pace: 'border-border bg-raised text-text',
  behind: 'border-warning/40 bg-warning/15 text-warning',
};

export function GoalsPage() {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalRecord | undefined>(undefined);
  const today = todayLocalDate();

  const data = useLiveQuery(async () => {
    const [goals, entries, trackers, tracks, settings] = await Promise.all([
      db.goals.filter((g) => g.deleted_at === null).toArray(),
      db.entries.filter((e) => e.deleted_at === null).toArray(),
      db.trackers.filter((t) => t.deleted_at === null && !t.hidden).toArray(),
      db.tracks.filter((tr) => tr.deleted_at === null).toArray(),
      db.settings.filter((s) => s.deleted_at === null).first(),
    ]);
    trackers.sort((a, b) => a.name.localeCompare(b.name));
    tracks.sort((a, b) => a.name.localeCompare(b.name));
    const weekStart = settings?.week_start ?? 'monday';
    const evaluated = goals.map((goal) => ({
      goal,
      evalResult: evaluateGoal(goal, entries, today, weekStart),
    }));
    return { evaluated, trackers, tracks };
  }, [today]);

  const handleDelete = async (goal: GoalRecord) => {
    await deleteGoal(goal.id);
    showToast({
      message: `Deleted goal "${goal.name}"`,
      onUndo: async () => {
        await restoreGoal(goal.id);
      },
    });
  };

  return (
    <section aria-labelledby="goals-heading" className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 id="goals-heading" className="font-display text-2xl font-bold tracking-tight">
            Goals
          </h1>
          <p className="mt-1 text-sm text-muted">
            Targets, progress, and expected pace.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingGoal(undefined);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New goal</span>
        </Button>
      </div>

      {!data ? (
        <p className="text-sm text-muted">Loading goals...</p>
      ) : data.evaluated.length === 0 ? (
        <EmptyState
          title="No goals yet"
          description="Create a daily, weekly, monthly, or yearly goal to track your pace."
          action={
            <Button
              onClick={() => {
                setEditingGoal(undefined);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create goal</span>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.evaluated.map(({ goal, evalResult }) => (
            <Card key={goal.id} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <ProgressRing percent={evalResult.percent} />
                <div className="min-w-0 space-y-1">
                  <h2 className="truncate font-display text-base font-semibold text-text">
                    {goal.name}
                  </h2>
                  <p className="text-xs text-muted tabular-nums">
                    {evalResult.actual} / {evalResult.target} ({goal.period}) · Expected pace:{' '}
                    {evalResult.expectedPace}
                  </p>
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      PACE_STYLES[evalResult.paceStatus]
                    }`}
                  >
                    {PACE_LABELS[evalResult.paceStatus]}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingGoal(goal);
                    setModalOpen(true);
                  }}
                  aria-label={`Edit goal ${goal.name}`}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-raised hover:text-text cursor-pointer"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(goal)}
                  aria-label={`Delete goal ${goal.name}`}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-danger/15 hover:text-danger cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {data ? (
        <GoalModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          trackers={data.trackers}
          tracks={data.tracks}
          goal={editingGoal}
        />
      ) : null}
    </section>
  );
}
