import { addDays, addMonths, addWeeks } from 'date-fns';
import type { ReminderRecord } from '../schema';

export function computeNextFireAt(
  currentIso: string,
  repeat: ReminderRecord['repeat'],
): string | null {
  const date = new Date(currentIso);
  if (Number.isNaN(date.getTime())) return null;

  if (repeat === 'none') return null;
  if (repeat === 'daily') return addDays(date, 1).toISOString();
  if (repeat === 'weekly') return addWeeks(date, 1).toISOString();
  return addMonths(date, 1).toISOString();
}

export function isReminderDue(reminder: ReminderRecord, now: Date = new Date()): boolean {
  if (reminder.deleted_at !== null || !reminder.enabled) return false;
  const fireMs = Date.parse(reminder.next_fire_at);
  if (Number.isNaN(fireMs)) return false;
  return fireMs <= now.getTime();
}

export function snoozeOneHourIso(now: Date = new Date()): string {
  return new Date(now.getTime() + 60 * 60 * 1000).toISOString();
}
