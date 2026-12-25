import { format } from 'date-fns';

/**
 * Returns today's date as YYYY-MM-DD in the user's local timezone.
 */
export function todayLocalDate(now: Date = new Date()): string {
  return format(now, 'yyyy-MM-dd');
}
