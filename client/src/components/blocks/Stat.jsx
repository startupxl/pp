import { card } from "../ui";

/** A white figure card next to the answer card. Pass valueClassName when the value is words, not a figure. */
export default function Stat({ label, value, sub, className = "", valueClassName = "mono mt-0.5 text-[24px] font-bold tracking-[-0.02em] text-ink" }) {
  return (
    <section aria-label={label} className={`${card} p-4 ${className}`}>
      <p className="text-[13px] text-ink-3">{label}</p>
      <p className={valueClassName}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-3">{sub}</p>}
    </section>
  );
}
