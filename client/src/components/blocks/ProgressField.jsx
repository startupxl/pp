/**
 * A 0–100 progress slider with the value beside it. Reports a number, or a
 * string when the stored value is a string (older documents).
 */
export default function ProgressField({ label, value, onChange, className = "", step = 5, suffix = "%", emptyText }) {
  const n = Math.min(100, Math.max(0, Number(value) || 0));
  const asString = typeof value === "string";
  const unset = emptyText !== undefined && (value === "" || value === null || value === undefined || !Number.isFinite(Number(value)));
  return (
    <span className={`flex min-w-0 items-center gap-2 ${className}`}>
      <input
        type="range"
        min={0}
        max={100}
        step={step}
        aria-label={label}
        value={n}
        onChange={(e) => onChange(asString ? e.target.value : Number(e.target.value))}
        className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[var(--color-accent)]"
      />
      <span className="mono w-10 shrink-0 text-right text-sm text-ink-2">{unset ? emptyText : `${n}${suffix}`}</span>
    </span>
  );
}
