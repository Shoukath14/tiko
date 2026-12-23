import type { ReactNode } from 'react';
import { TikoMark } from './TikoMark';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center">
      <TikoMark size={40} className="mb-4" />
      <h2 className="font-display text-lg font-semibold text-text">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
