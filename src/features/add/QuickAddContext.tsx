import { createContext, useContext } from 'react';
import type { EntryRecord } from '../../core/schema';

export interface QuickAddRequest {
  trackerId?: string;
  entry?: EntryRecord;
}

export interface QuickAddContextValue {
  openQuickAdd: (request?: QuickAddRequest) => void;
}

export const QuickAddContext = createContext<QuickAddContextValue | null>(null);

export function useQuickAdd(): QuickAddContextValue {
  const ctx = useContext(QuickAddContext);
  if (!ctx) {
    throw new Error('useQuickAdd must be used within QuickAddContext');
  }
  return ctx;
}
