import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { formatPaiseToINR, parseINRToPaise } from '../core/calc/money';
import type { EntryData, TrackerRecord } from '../core/schema';
import { Chip } from '../ui/Chip';
import { Input } from '../ui/Input';
import type { KindFormProps, KindModule, KindRowProps } from './types';

const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Other'];
const DEFAULT_METHODS = ['UPI', 'Cash', 'Card', 'Bank'];

const MONEY_PREFS_KEY = 'tiko:last-money-prefs';

interface MoneyPrefs {
  category?: string;
  method?: string;
}

function loadMoneyPrefs(): MoneyPrefs {
  try {
    const raw = localStorage.getItem(MONEY_PREFS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as MoneyPrefs;
  } catch {
    return {};
  }
}

export function saveMoneyPrefs(prefs: MoneyPrefs): void {
  try {
    localStorage.setItem(MONEY_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function defaultDirection(tracker: TrackerRecord): 'out' | 'in' {
  return tracker.config.direction === 'in' ? 'in' : 'out';
}

function MoneyForm({ value, onChange }: KindFormProps) {
  const initialPaise = typeof value.amount_paise === 'number' ? value.amount_paise : 0;
  const [amountText, setAmountText] = useState(() =>
    initialPaise > 0 ? String(initialPaise / 100) : '',
  );

  const direction = value.direction === 'in' ? 'in' : 'out';
  const category = typeof value.category === 'string' ? value.category : 'Other';
  const method = typeof value.method === 'string' ? value.method : 'UPI';

  const handleAmountChange = (raw: string) => {
    setAmountText(raw);
    const paise = parseINRToPaise(raw);
    onChange({
      ...value,
      amount_paise: paise ?? -1,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Chip
          active={direction === 'out'}
          onClick={() => onChange({ ...value, direction: 'out' })}
        >
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Expense</span>
        </Chip>
        <Chip
          active={direction === 'in'}
          onClick={() => onChange({ ...value, direction: 'in' })}
        >
          <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Income</span>
        </Chip>
      </div>

      <Input
        label="Amount (₹)"
        type="text"
        inputMode="decimal"
        placeholder="0"
        value={amountText}
        onChange={(e) => handleAmountChange(e.target.value)}
        autoFocus
      />

      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-muted">Category</span>
        <div className="flex flex-wrap gap-1.5">
          {DEFAULT_CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              active={category === cat}
              onClick={() => {
                saveMoneyPrefs({ category: cat, method });
                onChange({ ...value, category: cat });
              }}
            >
              {cat}
            </Chip>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-muted">Method</span>
        <div className="flex flex-wrap gap-1.5">
          {DEFAULT_METHODS.map((m) => (
            <Chip
              key={m}
              active={method === m}
              onClick={() => {
                saveMoneyPrefs({ category, method: m });
                onChange({ ...value, method: m });
              }}
            >
              {m}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  );
}

function MoneyRow({ entry }: KindRowProps) {
  const paise = typeof entry.data.amount_paise === 'number' ? entry.data.amount_paise : 0;
  const direction = entry.data.direction === 'in' ? 'in' : 'out';
  const category = typeof entry.data.category === 'string' ? entry.data.category : 'Other';
  const method = typeof entry.data.method === 'string' ? entry.data.method : '';

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-text">{category}</p>
        {method ? <p className="text-xs text-muted">{method}</p> : null}
      </div>
      <span
        className={`font-display text-base font-semibold tabular-nums ${
          direction === 'in' ? 'text-accent' : 'text-text'
        }`}
      >
        {direction === 'in' ? '+' : '-'}
        {formatPaiseToINR(paise)}
      </span>
    </div>
  );
}

export const moneyKind: KindModule = {
  kind: 'money',
  label: 'Money',
  defaultData: (tracker): EntryData => {
    const prefs = loadMoneyPrefs();
    return {
      amount_paise: 0,
      direction: defaultDirection(tracker),
      category: prefs.category ?? 'Food',
      method: prefs.method ?? 'UPI',
    };
  },
  validateData: (data) => {
    if (typeof data.amount_paise !== 'number' || data.amount_paise <= 0) {
      return 'Enter a valid amount greater than ₹0';
    }
    return null;
  },
  Form: MoneyForm,
  Row: MoneyRow,
  getSearchText: (entry) => {
    const cat = typeof entry.data.category === 'string' ? entry.data.category : '';
    const method = typeof entry.data.method === 'string' ? entry.data.method : '';
    const dir = entry.data.direction === 'in' ? 'income' : 'expense';
    return `${cat} ${method} ${dir}`.trim();
  },
};
