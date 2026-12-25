import type { SelectHTMLAttributes, ReactNode } from 'react';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  children: ReactNode;
}

export function Select({ label, id, className = '', children, ...rest }: SelectProps) {
  const selectId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <label className="block space-y-1.5">
      {label ? (
        <span className="block text-xs font-medium text-muted">{label}</span>
      ) : null}
      <select
        id={selectId}
        className={`min-h-11 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text focus:border-accent focus:outline-none ${className}`}
        {...rest}
      >
        {children}
      </select>
    </label>
  );
}
