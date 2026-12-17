/**
 * A compact select for grid cells: the cell shows a short code ("R"), the menu
 * shows the full words ("Responsible"). An empty value shows "—".
 */
export default function ChoiceCell({ label, value, options, onChange, className = "" }) {
  const v = value ?? "";
  const shown = options.find((o) => o.value === v);
  return (
    <span
      className={`relative inline-flex h-9 w-11 items-center justify-center rounded-[8px] border border-line bg-bg text-sm font-semibold text-ink focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-accent-tint)] ${v ? "" : "text-ink-3"} ${className}`}
    >
      <span aria-hidden="true">{shown && shown.value !== "" ? shown.short : "—"}</span>
      <select
        aria-label={label}
        value={v}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.long}
          </option>
        ))}
      </select>
    </span>
  );
}
