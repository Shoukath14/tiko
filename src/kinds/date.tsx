import { differenceInCalendarDays, parseISO } from 'date-fns';
import { Check } from 'lucide-react';
import { todayLocalDate } from '../core/calc/dates';
import type { EntryData } from '../core/schema';
import { Chip } from '../ui/Chip';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import type { KindFormProps, KindModule, KindRowProps } from './types';

function DateForm({ value, onChange }: KindFormProps) {
  const title = typeof value.title === 'string' ? value.title : '';
  const dueDate = typeof value.due_date === 'string' ? value.due_date : todayLocalDate();
  const repeat = typeof value.repeat === 'string' ? value.repeat : 'none';
  const done = value.done === true;

  return (
    <div className="space-y-4">
      <Input
        label="Title"
        type="text"
        placeholder="e.g. Semester exam, Bill due"
        value={title}
        onChange={(e) => onChange({ ...value, title: e.target.value })}
        autoFocus
      />
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Due date"
          type="date"
          value={dueDate}
          onChange={(e) => onChange({ ...value, due_date: e.target.value })}
        />
        <Select
          label="Repeat"
          value={repeat}
          onChange={(e) => onChange({ ...value, repeat: e.target.value })}
        >
          <option value="none">No repeat</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </Select>
      </div>
      <Chip active={done} onClick={() => onChange({ ...value, done: !done })}>
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{done ? 'Completed' : 'Mark completed'}</span>
      </Chip>
    </div>
  );
}

function DateRow({ entry }: KindRowProps) {
  const title = typeof entry.data.title === 'string' && entry.data.title ? entry.data.title : 'Due date';
  const dueDate = typeof entry.data.due_date === 'string' ? entry.data.due_date : entry.local_date;
  const done = entry.data.done === true;

  const daysLeft = differenceInCalendarDays(parseISO(dueDate), parseISO(todayLocalDate()));
  const badge = done
    ? 'Done'
    : daysLeft === 0
      ? 'Today'
      : daysLeft > 0
        ? `In ${daysLeft}d`
        : `${Math.abs(daysLeft)}d overdue`;

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className={`truncate text-sm font-medium ${done ? 'line-through text-muted' : 'text-text'}`}>
          {title}
        </p>
        <p className="text-xs text-muted tabular-nums">{dueDate}</p>
      </div>
      <span
        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums ${
          done
            ? 'border-accent/40 bg-accent/15 text-accent'
            : daysLeft < 0
              ? 'border-danger/40 bg-danger/15 text-danger'
              : 'border-border bg-raised text-muted'
        }`}
      >
        {badge}
      </span>
    </div>
  );
}

export const dateKind: KindModule = {
  kind: 'date',
  label: 'Date / Deadline',
  defaultData: (): EntryData => ({
    title: '',
    due_date: todayLocalDate(),
    repeat: 'none',
    done: false,
  }),
  validateData: (data) => {
    if (typeof data.due_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.due_date)) {
      return 'Valid due date is required';
    }
    return null;
  },
  Form: DateForm,
  Row: DateRow,
  getSearchText: (entry) => {
    const title = typeof entry.data.title === 'string' ? entry.data.title : '';
    const due = typeof entry.data.due_date === 'string' ? entry.data.due_date : '';
    return `${title} ${due}`.trim();
  },
};
