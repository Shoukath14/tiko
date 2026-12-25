import { beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/app/App';

function firstOf(elements: HTMLElement[]): HTMLElement {
  const first = elements[0];
  if (!first) {
    throw new Error('Expected at least one matching element');
  }
  return first;
}

describe('Tiko navigation shell', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
  });

  it('renders Today screen by default and navigates across top-level routes', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Today' })).toBeInTheDocument();

    await user.click(firstOf(screen.getAllByRole('link', { name: 'All' })));
    expect(await screen.findByRole('heading', { name: 'All' })).toBeInTheDocument();

    await user.click(firstOf(screen.getAllByRole('link', { name: 'Goals' })));
    expect(await screen.findByRole('heading', { name: 'Goals' })).toBeInTheDocument();

    await user.click(firstOf(screen.getAllByRole('link', { name: 'Review' })));
    expect(await screen.findByRole('heading', { name: 'Review' })).toBeInTheDocument();

    await user.click(firstOf(screen.getAllByRole('link', { name: 'Settings' })));
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
  });

  it('opens and closes the Quick Add modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(firstOf(screen.getAllByRole('button', { name: 'Quick add entry' })));
    expect(await screen.findByRole('dialog', { name: 'Quick Add' })).toBeInTheDocument();

    await user.click(firstOf(screen.getAllByRole('button', { name: 'Close' })));
    expect(screen.queryByRole('dialog', { name: 'Quick Add' })).not.toBeInTheDocument();
  });

  it('switches accent preset in Settings', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(firstOf(screen.getAllByRole('link', { name: 'Settings' })));
    const blueButton = await screen.findByRole('button', { name: 'Blue' });
    await user.click(blueButton);

    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-accent')).toBe('blue');
      expect(blueButton).toHaveAttribute('aria-pressed', 'true');
    });
  });
});
