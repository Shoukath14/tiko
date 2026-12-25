import { lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../core/sync/auth';
import { SyncProvider } from '../core/sync/useSync';
import { TodayPage } from '../features/today/TodayPage';
import { Layout } from './Layout';

const AllPage = lazy(() =>
  import('../features/all/AllPage').then((m) => ({ default: m.AllPage })),
);
const CategoryPage = lazy(() =>
  import('../features/category/CategoryPage').then((m) => ({ default: m.CategoryPage })),
);
const TrackerPage = lazy(() =>
  import('../features/tracker/TrackerPage').then((m) => ({ default: m.TrackerPage })),
);
const TrackPage = lazy(() =>
  import('../features/tracks/TrackPage').then((m) => ({ default: m.TrackPage })),
);
const GoalsPage = lazy(() =>
  import('../features/goals/GoalsPage').then((m) => ({ default: m.GoalsPage })),
);
const ReviewPage = lazy(() =>
  import('../features/review/ReviewPage').then((m) => ({ default: m.ReviewPage })),
);
const SettingsPage = lazy(() =>
  import('../features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

export function App() {
  return (
    <AuthProvider>
      <SyncProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<TodayPage />} />
              <Route path="all" element={<AllPage />} />
              <Route path="category/:categoryId" element={<CategoryPage />} />
              <Route path="tracker/:trackerId" element={<TrackerPage />} />
              <Route path="track/:trackId" element={<TrackPage />} />
              <Route path="goals" element={<GoalsPage />} />
              <Route path="review" element={<ReviewPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </SyncProvider>
    </AuthProvider>
  );
}
