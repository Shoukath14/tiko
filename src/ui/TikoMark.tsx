interface TikoMarkProps {
  size?: number;
  className?: string;
}

export function TikoMark({ size = 28, className = '' }: TikoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.5" />
      <circle cx="11.5" cy="13.5" r="2" fill="var(--accent)" />
      <circle cx="20.5" cy="13.5" r="2" fill="var(--accent)" />
      <circle cx="16" cy="19.5" r="1.25" fill="var(--accent)" />
    </svg>
  );
}
