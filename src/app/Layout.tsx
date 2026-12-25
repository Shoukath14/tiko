import { Suspense, useCallback, useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  CalendarCheck,
  LayoutGrid,
  Plus,
  Target,
  BarChart3,
  Settings,
} from 'lucide-react';
import { TikoMark } from '../ui/TikoMark';
import { SyncBadge } from '../ui/SyncBadge';
import { Button } from '../ui/Button';
import { ToastProvider } from '../ui/Toast';
import { QuickAddContext, type QuickAddRequest } from '../features/add/QuickAddContext';
import { QuickAddModal } from '../features/add/QuickAddModal';
import { useSync } from '../core/sync/useSync';

const navItems = [
  { to: '/', label: 'Today', icon: CalendarCheck, end: true },
  { to: '/all', label: 'All', icon: LayoutGrid, end: false },
  { to: '/goals', label: 'Goals', icon: Target, end: false },
  { to: '/review', label: 'Review', icon: BarChart3, end: false },
] as const;

export function Layout() {
  const [addOpen, setAddOpen] = useState(false);
  const [addRequest, setAddRequest] = useState<QuickAddRequest>({});
  const { status: syncStatus, pendingCount } = useSync();

  const openQuickAdd = useCallback((request: QuickAddRequest = {}) => {
    setAddRequest(request);
    setAddOpen(true);
  }, []);

  return (
    <ToastProvider>
      <QuickAddContext.Provider value={{ openQuickAdd }}>
        <div className="min-h-dvh bg-bg text-text lg:flex">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-accent"
          >
            Skip to content
          </a>
          {/* Desktop Left Sidebar (1024px+) */}
          <aside
            aria-label="Primary navigation"
            className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-border lg:bg-surface lg:p-4"
          >
            <div className="flex items-center justify-between px-2 py-2">
              <Link to="/" className="flex items-center gap-2.5 text-text no-underline">
                <TikoMark size={28} />
                <span className="font-display text-xl font-bold tracking-tight">Tiko</span>
              </Link>
            </div>

            <div className="mt-4">
              <Button
                variant="primary"
                className="w-full"
                onClick={() => openQuickAdd()}
                aria-label="Quick add entry"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add</span>
              </Button>
            </div>

            <nav className="mt-6 flex flex-1 flex-col gap-1">
              {navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-150 ${
                      isActive
                        ? 'bg-raised text-accent'
                        : 'text-muted hover:bg-raised/60 hover:text-text'
                    }`
                  }
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="mt-auto flex flex-col gap-3 border-t border-border pt-4">
              <div className="px-2">
                <SyncBadge status={syncStatus} pendingCount={pendingCount} />
              </div>
              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-raised text-accent'
                      : 'text-muted hover:bg-raised/60 hover:text-text'
                  }`
                }
              >
                <Settings className="h-5 w-5" aria-hidden="true" />
                <span>Settings</span>
              </NavLink>
            </div>
          </aside>

          {/* Main Content Area */}
          <div className="flex min-h-dvh flex-1 flex-col pb-20 lg:pb-0">
            {/* Mobile Top Header */}
            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-bg/95 px-4 py-3 backdrop-blur-xs lg:hidden">
              <Link to="/" className="flex items-center gap-2 text-text no-underline">
                <TikoMark size={26} />
                <span className="font-display text-lg font-bold tracking-tight">Tiko</span>
              </Link>
              <div className="flex items-center gap-2">
                <SyncBadge status={syncStatus} pendingCount={pendingCount} />
                <NavLink
                  to="/settings"
                  aria-label="Settings"
                  className={({ isActive }) =>
                    `inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-150 ${
                      isActive
                        ? 'bg-raised text-accent'
                        : 'text-muted hover:bg-raised hover:text-text'
                    }`
                  }
                >
                  <Settings className="h-5 w-5" aria-hidden="true" />
                </NavLink>
              </div>
            </header>

            <main id="main-content" className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-6 lg:px-8 lg:py-8">
              <Suspense fallback={<p className="py-8 text-center text-sm text-muted">Loading...</p>}>
                <Outlet />
              </Suspense>
            </main>
          </div>

          {/* Mobile Bottom Navigation */}
          <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xs lg:hidden"
          >
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  isActive ? 'text-accent' : 'text-muted hover:text-text'
                }`
              }
            >
              <CalendarCheck className="h-5 w-5" aria-hidden="true" />
              <span>Today</span>
            </NavLink>

            <NavLink
              to="/all"
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  isActive ? 'text-accent' : 'text-muted hover:text-text'
                }`
              }
            >
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
              <span>All</span>
            </NavLink>

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => openQuickAdd()}
                aria-label="Quick add entry"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-on-accent shadow-md transition-transform duration-150 active:scale-95 cursor-pointer"
              >
                <Plus className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>

            <NavLink
              to="/goals"
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  isActive ? 'text-accent' : 'text-muted hover:text-text'
                }`
              }
            >
              <Target className="h-5 w-5" aria-hidden="true" />
              <span>Goals</span>
            </NavLink>

            <NavLink
              to="/review"
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  isActive ? 'text-accent' : 'text-muted hover:text-text'
                }`
              }
            >
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
              <span>Review</span>
            </NavLink>
          </nav>

          <QuickAddModal
            open={addOpen}
            onClose={() => setAddOpen(false)}
            initialTrackerId={addRequest.trackerId}
            editingEntry={addRequest.entry}
          />
        </div>
      </QuickAddContext.Provider>
    </ToastProvider>
  );
}
