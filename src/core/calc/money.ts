const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/**
 * Formats integer paise into ₹ (e.g., 15000 -> "₹150", 15050 -> "₹150.5").
 */
export function formatPaiseToINR(paise: number): string {
  return inrFormatter.format(paise / 100);
}

/**
 * Parses a rupee string (e.g. "150", "150.50") into integer paise.
 * Returns null if invalid or negative.
 */
export function parseINRToPaise(raw: string): number | null {
  const cleaned = raw.trim().replaceAll(',', '').replace(/^₹\s*/, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) {
    return null;
  }
  return Math.round(value * 100);
}
