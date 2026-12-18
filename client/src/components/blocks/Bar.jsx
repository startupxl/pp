const TONES = {
  accent: "bg-accent",
  success: "bg-success",
  warn: "bg-warn",
  flag: "bg-flag",
  glow: "bg-glow-1",
};

/** A plain progress bar. Decorative: always pair it with the number in text. */
export default function Bar({ value, max = 100, tone = "accent", className = "" }) {
  const v = Number(value);
  const m = Number(max) > 0 ? Number(max) : 100;
  const width = Math.max(0, Math.min(100, Number.isFinite(v) ? (v / m) * 100 : 0));
  return (
    <span aria-hidden="true" className={`block h-1.5 overflow-hidden rounded-full ${tone === "glow" ? "bg-white/15" : "bg-bg-soft"} ${className}`}>
      <span data-bar-fill className={`block h-full rounded-full ${TONES[tone] || TONES.accent}`} style={{ width: `${width}%` }} />
    </span>
  );
}
