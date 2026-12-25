import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, id, className = '', ...rest }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <label className="block space-y-1.5">
      {label ? (
        <span className="block text-xs font-medium text-muted">{label}</span>
      ) : null}
      <input
        id={inputId}
        className={`min-h-11 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-muted/60 focus:border-accent focus:outline-none ${className}`}
        {...rest}
      />
      {error ? <span className="block text-xs text-danger">{error}</span> : null}
    </label>
  );
}
