import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app/App';
import { formatPaiseToINR, parseINRToPaise } from '../src/core/calc/money';
import { db, ensureStarterData, starterTrackerId } from '../src/core/db';

function firstOf(elements: HTMLElement[]): HTMLElement {
  const first = elements[0];
  if (!first) {
    throw new Error('Expected at least one matching element');
  }
  return first;
}

describe('Phase 2: First trackers (check, money, list, quick add, undo)', () => {
  beforeEach(async () => {
    window.history.pushState({}, '', '/');
    await db.categories.clear();
    await db.trackers.clear();
    await db.entries.clear();
    await db.outbox.clear();
    await db.settings.clear();
    localStorage.clear();
    await ensureStarterData(db);
  });

  it('formats and parses INR paise accurately', () => {
    expect(parseINRToPaise('150')).toBe(15000);
    expect(parseINRToPaise('150.50')).toBe(15050);
    expect(parseINRToPaise('₹ 49.99')).toBe(4999);
    expect(parseINRToPaise('-10')).toBeNull();
    expect(parseINRToPaise('abc')).toBeNull();

    expect(formatPaiseToINR(15000)).toBe('₹150');
    expect(formatPaiseToINR(15050)).toBe('₹150.5');
  });

  it('logs a habit on Today and supports Undo', async () => {
    const user = userEvent.setup();
    render(<App />);

    const habitsBtn = await screen.findByRole('button', { name: /Habits/ }, { timeout: 5000 });
    await user.click(habitsBtn);

    expect(await screen.findByText('Logged Habits')).toBeInTheDocument();
    const habitsId = starterTrackerId('daily-core', 'habits');
    await waitFor(async () => {
      const count = await db.entries
        .where('tracker_id')
        .equals(habitsId)
        .filter((e) => e.deleted_at === null)
        .count();
      expect(count).toBe(1);
    });

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(async () => {
      const count = await db.entries
        .where('tracker_id')
        .equals(habitsId)
        .filter((e) => e.deleted_at === null)
        .count();
      expect(count).toBe(0);
    });
  });

  it('logs an expense via Quick Add, views it on Tracker screen, deletes, and restores with Undo', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(firstOf(screen.getAllByRole('button', { name: 'Quick add entry' })));
    const trackerSelect = await screen.findByLabelText('Tracker');
    const expensesId = starterTrackerId('money', 'expenses');
    await user.selectOptions(trackerSelect, expensesId);

    const amountInput = await screen.findByLabelText('Amount (₹)');
    await user.type(amountInput, '250');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved to Expenses')).toBeInTheDocument();
    expect(await screen.findByText('-₹250')).toBeInTheDocument();

    // Navigate to Tracker screen for Expenses
    await user.click(screen.getByText('-₹250'));
    expect(await screen.findByRole('heading', { name: 'Expenses' })).toBeInTheDocument();

    // Delete the entry and Undo
    const deleteBtn = await screen.findByRole('button', { name: /Delete entry on/ });
    await user.click(deleteBtn);
    expect(await screen.findByText('Deleted entry from Expenses')).toBeInTheDocument();
    expect(await screen.findByText('No entries yet')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('-₹250')).toBeInTheDocument();
  });

  it('logs a list item with title, status, and note', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(firstOf(screen.getAllByRole('button', { name: 'Quick add entry' })));
    const trackerSelect = await screen.findByLabelText('Tracker');
    const tasksId = starterTrackerId('daily-core', 'tasks');
    await user.selectOptions(trackerSelect, tasksId);

    await user.type(await screen.findByLabelText('Title'), 'Ship Phase 2');
    await user.click(screen.getByRole('button', { name: 'doing' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved to Tasks')).toBeInTheDocument();
    expect(await screen.findByText('Ship Phase 2')).toBeInTheDocument();
  });
});
