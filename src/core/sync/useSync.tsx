import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { SyncStatus } from '../../ui/SyncBadge';
import { db } from '../db';
import { useAuth } from './auth';
import { runSync, SupabaseSyncTransport } from './engine';
import { uploadPendingPhotos } from './photos';
import { getSupabaseClient } from './supabase';

interface SyncContextValue {
  status: SyncStatus;
  pendingCount: number;
  lastError: string | null;
  lastSyncedAt: string | null;
  syncNow: () => Promise<void>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

const DEBOUNCE_MS = 1200;
const MAX_BACKOFF_MS = 60_000;

export function SyncProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const pendingCount = useLiveQuery(() => db.outbox.count(), []) ?? 0;

  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const runningRef = useRef(false);
  const retryAttemptRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);
  const syncNowRef = useRef<() => Promise<void>>(async () => {});

  const syncNow = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    if (runningRef.current) return;

    runningRef.current = true;
    try {
      const transport = new SupabaseSyncTransport(supabase);
      await runSync(db, transport, user.id);
      await uploadPendingPhotos(db, supabase, user.id);
      retryAttemptRef.current = 0;
      setLastError(null);
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed';
      setLastError(message);

      retryAttemptRef.current += 1;
      const delay = Math.min(MAX_BACKOFF_MS, 2000 * 2 ** (retryAttemptRef.current - 1));
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
      }
      retryTimerRef.current = window.setTimeout(() => {
        void syncNowRef.current();
      }, delay);
    } finally {
      runningRef.current = false;
    }
  }, [user]);

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      void syncNow();
    };
    const handleOffline = () => setOnline(false);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncNow();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [syncNow]);

  // Initial sync on sign-in / app open
  useEffect(() => {
    syncNowRef.current = syncNow;
    if (!user) return;
    const timer = window.setTimeout(() => {
      void syncNow();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [user, syncNow]);

  // Debounced sync when outbox changes
  useEffect(() => {
    if (!user || pendingCount === 0 || !online) return;
    const timer = window.setTimeout(() => {
      void syncNow();
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [user, pendingCount, online, syncNow]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  let status: SyncStatus = 'local';
  if (!online) {
    status = 'offline';
  } else if (user) {
    if (lastError) {
      status = 'error';
    } else if (pendingCount > 0) {
      status = 'pending';
    } else {
      status = 'synced';
    }
  }

  return (
    <SyncContext.Provider
      value={{
        status,
        pendingCount,
        lastError,
        lastSyncedAt,
        syncNow,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
}

export function useSync(): SyncContextValue {
  const ctx = useContext(SyncContext);
  if (!ctx) {
    throw new Error('useSync must be used within SyncProvider');
  }
  return ctx;
}
