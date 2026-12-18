import Icon from "../Icon";
import { card } from "../ui";

/** Pass / not-yet checks, in words and icons (never colour alone). */
export default function CheckList({ label, items, className = "" }) {
  return (
    <section className={`${card} p-4 ${className}`}>
      <h3 className="text-[15px] font-bold text-ink">{label}</h3>
      <ul aria-label={label} className="mt-2 flex flex-col divide-y divide-line">
        {items.map((it) => (
          <li key={it.label} className="flex items-start gap-2 py-2">
            <Icon
              name={it.pass ? "check_circle" : "error"}
              className={`mt-px text-[18px] ${it.pass ? "text-success-ink" : "text-warn"}`}
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">{it.label}</span>
              {it.hint && <span className="block text-[13px] text-ink-3">{it.hint}</span>}
            </span>
            <span className={`mono shrink-0 text-[12px] font-semibold ${it.pass ? "text-success-ink" : "text-warn"}`}>
              {it.pass ? "Passed" : it.failText || "Not yet"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
