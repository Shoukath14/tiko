import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';

interface ToastOptions {
  message: string;
  onUndo?: () => void | Promise<void>;
  durationMs?: number;
}

interface ToastState extends ToastOptions {
  id: number;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (options: ToastOptions) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      const id = Date.now();
      setToast({ ...options, id });
      timerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, options.durationMs ?? 5000);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleUndo = async () => {
    if (!toast?.onUndo) return;
    const undoFn = toast.onUndo;
    dismiss();
    await undoFn();
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-border bg-raised px-4 py-3 text-sm text-text shadow-xl lg:bottom-6"
        >
          <span>{toast.message}</span>
          <div className="flex items-center gap-2">
            {toast.onUndo ? (
              <button
                type="button"
                onClick={() => void handleUndo()}
                className="min-h-9 rounded-lg px-2.5 text-xs font-semibold text-accent hover:bg-surface cursor-pointer"
              >
                Undo
              </button>
            ) : null}
            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss notification"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-text cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
