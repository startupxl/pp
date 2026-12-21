const box =
  "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-tint)] focus:outline-none";

/**
 * A dropdown that shows what's stored, even a value outside the options.
 * A blank shows "Choose", not the first option.
 */
export default function SelectField({ label, value, options, onChange, id, className = "" }) {
  const stored = String(value ?? "");
  const known = options.some((o) => String(o.value) === stored);
  return (
    <select id={id} aria-label={label} value={stored} onChange={(e) => onChange(e.target.value)} className={`${box} ${className}`}>
      {!stored && !known && <option value="">Choose</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
      {stored && !known && <option value={stored}>{stored}</option>}
    </select>
  );
}
