/** Five-star rating display with partial fill. Server- and client-safe. */
export function Stars({ value, size = 14, className = "" }: { value: number; size?: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const row = (fill: string) => (
    <span className="flex" style={{ gap: size * 0.12 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M10 1.6l2.5 5.4 5.9.6-4.4 4 1.2 5.8L10 14.5l-5.2 2.9L6 11.6l-4.4-4 5.9-.6z"
            fill={fill}
          />
        </svg>
      ))}
    </span>
  );
  return (
    <span className={`relative inline-flex ${className}`} role="img" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      {row("#e2dbcd")}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}>
        {row("#b5945b")}
      </span>
    </span>
  );
}
