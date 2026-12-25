import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  children: ReactNode;
}

export function Chip({ active = false, className = '', children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors duration-150 cursor-pointer ${
        active
          ? 'border-accent bg-accent/15 text-accent'
          : 'border-border bg-raised text-muted hover:text-text'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
