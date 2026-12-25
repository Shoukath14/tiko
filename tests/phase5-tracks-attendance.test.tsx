import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app/App';
import { createEntry, createTrack } from '../src/core/actions';
import { calculateAttendance } from '../src/core/calc/attendance';
import { parseTopicsCsv } from '../src/core/calc/csvTopics';
import { db, ensureStarterData, starterCategoryId, starterTrackerId } from '../src/core/db';

describe('Phase 5: Categories, Tracks, Topics, CSV Import, Attendance', () => {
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

  it('calculates attendance formulas accurately including zero classes and cancelled classes', () => {
    // Zero classes -> null
    expect(calculateAttendance({ present: 0, absent: 0, cancelled: 3 })).toBeNull();

    // Cancelled classes are ignored: 15 present, 5 absent -> 75% safe, canMiss = 0
    const exact = calculateAttendance({ present: 15, absent: 5, cancelled: 4 });
    expect(exact).not.toBeNull();
    expect(exact?.total).toBe(20);
    expect(exact?.percent).toBe(75);
    expect(exact?.status).toBe('safe');
    expect(exact?.canMiss).toBe(0);

    // 18 present, 2 absent -> 90%, floor(18/0.75 - 20) = 4
    const safe = calculateAttendance({ present: 18, absent: 2 });
    expect(safe?.status).toBe('safe');
    expect(safe?.canMiss).toBe(4);

    // 10 present, 10 absent -> 50%, ceil((0.75*20 - 10) / 0.25) = 20
    const low = calculateAttendance({ present: 10, absent: 10 });
    expect(low?.status).toBe('low');
    expect(low?.mustAttend).toBe(20);

    // Custom minimum 80%: 8 present, 2 absent -> 80%, canMiss = 0
    const customMin = calculateAttendance({ present: 8, absent: 2, minRatio: 0.8 });
    expect(customMin?.status).toBe('safe');
    expect(customMin?.canMiss).toBe(0);
  });

  it('parses CSV topics with subtopics and reports row errors', () => {
    const csv = [
      'topic,subtopic,target_date,hours',
      'Trees,AVL Trees,2026-12-30,2.5',
      'Graphs,,2027-01-05,5',
      ',Orphan subtopic,2027-01-05,2',
      'DP,Memoization,bad-date,3',
      'Greedy,Activity Selection,2027-01-10,not-a-number',
    ].join('\n');

    const result = parseTopicsCsv(csv);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toMatchObject({
      topic: 'Trees',
      subtopic: 'AVL Trees',
      target_date: '2026-12-30',
      est_hours: 2.5,
    });
    expect(result.errors).toHaveLength(3);
    expect(result.errors.map((e) => e.line)).toEqual([4, 5, 6]);
  });

  it('imports CSV topics into a track, moves track across categories keeping history, and shows attendance', async () => {
    const user = userEvent.setup();
    const academicsId = starterCategoryId('academics');
    const skillsId = starterCategoryId('skills-and-career');

    const track = await createTrack({ category_id: academicsId, name: 'CSE211' });
    const attendanceId = starterTrackerId('academics', 'attendance');

    // Log 4 present, 1 absent, 1 cancelled for CSE211
    for (let i = 0; i < 4; i++) {
      await createEntry({
        tracker_id: attendanceId,
        track_id: track.id,
        local_date: `2026-12-0${i + 1}`,
        data: { title: 'Lecture', status: 'present' },
      });
    }
    await createEntry({
      tracker_id: attendanceId,
      track_id: track.id,
      local_date: '2026-12-05',
      data: { title: 'Lecture', status: 'absent' },
    });
    await createEntry({
      tracker_id: attendanceId,
      track_id: track.id,
      local_date: '2026-12-06',
      data: { title: 'Lecture', status: 'cancelled' },
    });

    window.history.pushState({}, '', `/category/${academicsId}`);
    render(<App />);

    // Attendance summary shows 80% (4/5) and Can miss 0
    expect(await screen.findByText('80%')).toBeInTheDocument();
    expect(screen.getByText(/4\/5 attended/)).toBeInTheDocument();

    // Open track and import CSV
    await user.click(screen.getByRole('link', { name: /CSE211/ }));
    expect(await screen.findByRole('heading', { name: 'CSE211' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Import CSV' }));
    await user.type(
      await screen.findByLabelText('CSV input'),
      'Trees,BST,2026-12-30,3',
    );
    await user.click(screen.getByRole('button', { name: 'Import' }));

    expect(await screen.findByText('Trees')).toBeInTheDocument();
    expect(screen.getByText('BST')).toBeInTheDocument();

    // Move track to Skills and career; linked entries stay attached
    await user.selectOptions(screen.getByLabelText('Category'), skillsId);
    const updatedTrack = await db.tracks.get(track.id);
    expect(updatedTrack?.category_id).toBe(skillsId);
    expect(await screen.findByText('Linked entries')).toBeInTheDocument();
  });
});
