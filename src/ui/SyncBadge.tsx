import { CheckCircle2, CloudOff, AlertCircle, RefreshCw } from 'lucide-react';

export type SyncStatus = 'local' | 'synced' | 'pending' | 'offline' | 'error';

interface SyncBadgeProps {
  status?: SyncStatus;
  pendingCount?: number;
}

export function SyncBadge({ status = 'local', pendingCount = 0 }: SyncBadgeProps) {
  if (status === 'offline') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
        <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Offline</span>
      </span>
    );
  }

  if (status === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/40 bg-danger/10 px-3 py-1 text-xs font-medium text-danger">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Sync error</span>
      </span>
    );
  }

  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-3 py-1 text-xs font-medium text-warning">
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="tabular-nums">{pendingCount} waiting</span>
      </span>
    );
  }

  if (status === 'synced') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-accent">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Synced</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
      <CheckCircle2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
      <span>Local only</span>
    </span>
  );
}
