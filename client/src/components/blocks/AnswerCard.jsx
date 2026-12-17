/** The dark "answer first" card: the one number or verdict the framework produces. */
export default function AnswerCard({ label, value, unit, sub, children, className = "", valueClassName = "text-[32px]" }) {
  return (
    <section aria-label={label} className={`relative overflow-hidden rounded-[16px] border border-ink bg-ink p-4 text-white ${className}`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full"
        style={{ background: "radial-gradient(closest-side, rgba(68,76,231,.55), transparent)" }}
      />
      <p className="relative text-[13px] text-glow-1">{label}</p>
      {value !== undefined && value !== null && (
        <p className={`relative mt-0.5 ${valueClassName} font-extrabold leading-tight tracking-[-0.03em]`}>
          {value} {unit && <span className="text-lg font-semibold">{unit}</span>}
        </p>
      )}
      {sub && <p className="relative text-xs text-line-2">{sub}</p>}
      {children && <div className="relative mt-1">{children}</div>}
    </section>
  );
}
