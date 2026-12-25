import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app/App';
import { createEntry, createTrack } from '../src/core/actions';
import {
  buildCountByStatus,
  buildDateStatusCounts,
  buildDurationSeries,
  buildHeatmapCells,
  buildMoneyChart,
  buildNumberSeries,
  buildProgressSeries,
  buildSetsSeries,
} from '../src/core/calc/charts';
import { buildReviewComparison } from '../src/core/calc/review';
import { db, ensureStarterData, starterCategoryId, starterTrackerId } from '../src/core/db';
import { buildSearchIndex } from '../src/features/search/searchIndex';

describe('Phase 7: Insight (Charts, Review, Search)', () => {
  beforeEach(async () => {
    window.history.pushState({}, '', '/');
    await db.categories.clear();
    await db.trackers.clear();
    await db.tracks.clear();
    await db.topics.clear();
    await db.entries.clear();
    await db.outbox.clear();
    await db.settings.clear();
    localStorage.clear();
    await ensureStarterData(db);
  });

  it('aggregates chart data for all 9 tracker kinds', async () => {
    const e1 = await createEntry({
      tracker_id: starterTrackerId('daily-core', 'water'),
      local_date: '2026-12-21',
      data: { value: 2 },
    });
    const e2 = await createEntry({
      tracker_id: starterTrackerId('daily-core', 'water'),
      local_date: '2026-12-22',
      data: { value: 4 },
    });
    const numSeries = buildNumberSeries([e1, e2]);
    expect(numSeries).toHaveLength(2);
    expect(numSeries[1]?.avg7).toBe(3);

    const dur = buildDurationSeries([
      await createEntry({
        tracker_id: starterTrackerId('daily-core', 'deep-work'),
        local_date: '2026-12-23',
        data: { minutes: 90 },
      }),
    ]);
    expect(dur.totalMinutes).toBe(90);

    const money = buildMoneyChart([
      await createEntry({
        tracker_id: starterTrackerId('money', 'expenses'),
        local_date: '2026-12-23',
        data: { amount_paise: 50000, direction: 'out', category: 'Food' },
      }),
    ]);
    expect(money.totalOutPaise).toBe(50000);
    expect(money.byCategory[0]).toEqual({ name: 'Food', value: 500 });

    const prog = buildProgressSeries([
      await createEntry({
        tracker_id: starterTrackerId('watch-listen-read', 'books'),
        local_date: '2026-12-23',
        data: { current: 50, total: 200 },
      }),
    ]);
    expect(prog[0]?.percent).toBe(25);

    const sets = buildSetsSeries([
      await createEntry({
        tracker_id: starterTrackerId('fitness-and-food', 'sets'),
        local_date: '2026-12-23',
        data: { exercise: 'Squat', sets: [{ reps: 5, weight: 100 }] },
      }),
    ]);
    expect(sets.bestWeight).toBe(100);
    expect(sets.bestVolume).toBe(500);

    const heat = buildHeatmapCells(
      [
        await createEntry({
          tracker_id: starterTrackerId('daily-core', 'habits'),
          local_date: '2026-12-23',
          data: { done: true },
        }),
      ],
      14,
      '2026-12-23',
    );
    expect(heat).toHaveLength(14);
    expect(heat[13]?.count).toBe(1);

    const dateCounts = buildDateStatusCounts(
      [
        await createEntry({
          tracker_id: starterTrackerId('academics', 'exams'),
          local_date: '2026-12-23',
          data: { title: 'Exam', due_date: '2026-12-20', done: false },
        }),
      ],
      '2026-12-23',
    );
    expect(dateCounts.find((c) => c.name === 'Overdue')?.count).toBe(1);

    const listCounts = buildCountByStatus([
      await createEntry({
        tracker_id: starterTrackerId('daily-core', 'tasks'),
        local_date: '2026-12-23',
        data: { title: 'Task 1', status: 'doing' },
      }),
    ]);
    expect(listCounts).toEqual([{ name: 'doing', count: 1 }]);
  });

  it('indexes and searches categories, trackers, tracks, and entries with MiniSearch', async () => {
    const academicsId = starterCategoryId('academics');
    await createTrack({ category_id: academicsId, name: 'Operating Systems' });
    await createEntry({
      tracker_id: starterTrackerId('money', 'expenses'),
      local_date: '2026-12-23',
      data: { amount_paise: 12000, direction: 'out', category: 'Coffee', method: 'UPI' },
    });

    const [categories, trackers, tracks, topics, entries] = await Promise.all([
      db.categories.toArray(),
      db.trackers.toArray(),
      db.tracks.toArray(),
      db.topics.toArray(),
      db.entries.toArray(),
    ]);

    const index = buildSearchIndex({ categories, trackers, tracks, topics, entries });
    const trackHits = index.search('Operating');
    expect(trackHits.some((h) => h.title === 'Operating Systems')).toBe(true);

    const entryHits = index.search('Coffee');
    expect(entryHits.some((h) => String(h.title).includes('Coffee'))).toBe(true);
  });

  it('computes weekly review totals and previous week comparison', async () => {
    const habitsId = starterTrackerId('daily-core', 'habits');
    const studyId = starterTrackerId('academics', 'study-hours');

    // Previous week (Dec 14-20)
    await createEntry({ tracker_id: studyId, local_date: '2026-12-15', data: { minutes: 60 } });
    // Current week (Dec 21-27)
    await createEntry({ tracker_id: habitsId, local_date: '2026-12-21', data: { done: true } });
    await createEntry({ tracker_id: studyId, local_date: '2026-12-22', data: { minutes: 120 } });

    const [entries, trackers] = await Promise.all([db.entries.toArray(), db.trackers.toArray()]);
    const review = buildReviewComparison({
      period: 'week',
      referenceDate: '2026-12-23',
      weekStart: 'monday',
      entries,
      trackers,
    });

    expect(review.current.habitsDone).toBe(1);
    expect(review.current.durationMinutes).toBe(120);
    expect(review.previous.durationMinutes).toBe(60);
  });

  it('allows searching from AllPage and logging a win on ReviewPage', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/all');
    render(<App />);

    const searchInput = await screen.findByLabelText('Search everything');
    await user.type(searchInput, 'Expenses');
    expect(await screen.findByText('Search results (1)')).toBeInTheDocument();

    const reviewLink = screen.getAllByRole('link', { name: 'Review' })[0];
    if (!reviewLink) throw new Error('Review link not found');
    await user.click(reviewLink);
    expect(await screen.findByRole('heading', { name: 'Review' })).toBeInTheDocument();

    await user.type(await screen.findByLabelText('Add win or blocker'), 'Finished Phase 7');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByText('Finished Phase 7')).toBeInTheDocument();
  });
});
