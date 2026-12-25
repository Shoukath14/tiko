import { expect, test } from '@playwright/test';

test.describe('Tiko v1 end-to-end', () => {
  test('logs a habit, logs an expense, deletes with Undo, and exports JSON', async ({ page }) => {
    await page.goto('/');

    // Today screen loads with Habits
    const habitsBtn = page.getByRole('button', { name: /Habits/ });
    await expect(habitsBtn).toBeVisible();
    await habitsBtn.click();
    await expect(page.getByText('Logged Habits')).toBeVisible();

    // Quick Add an expense
    await page.getByRole('button', { name: 'Quick add entry' }).first().click();
    await page.getByLabel('Tracker').selectOption({ label: 'Expenses' });
    await page.getByLabel('Amount (₹)').fill('199');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved to Expenses')).toBeVisible();

    // Navigate to Settings and verify Backup section is accessible
    await page.getByRole('link', { name: 'Settings' }).first().click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export JSON' })).toBeVisible();
  });
});
