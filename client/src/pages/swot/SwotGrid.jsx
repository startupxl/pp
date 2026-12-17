import Icon from "../../components/Icon";

// The classic 2×2: helpful on the left, harmful on the right; internal on top, external below.
export const QUADRANTS = [
  { key: "strengths", label: "Strengths", icon: "trending_up", tone: "bg-success-tint text-success-ink", hint: "Internal, helps you" },
  { key: "weaknesses", label: "Weaknesses", icon: "trending_down", tone: "bg-flag-tint text-flag", hint: "Internal, holds you back" },
  { key: "opportunities", label: "Opportunities", icon: "lightbulb", tone: "bg-accent-tint text-accent", hint: "External, could help" },
  { key: "threats", label: "Threats", icon: "shield", tone: "bg-warn-tint text-warn", hint: "External, could hurt" },
];

const itemsOf = (analysis, key) => {
  const list = analysis?.quadrants?.[key];
  return Array.isArray(list) ? list.map((i) => (typeof i === "string" ? i : i?.text)).filter(Boolean) : [];
};

export default function SwotGrid({ analysis, empty = "Nothing yet." }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {QUADRANTS.map((q) => {
        const items = itemsOf(analysis, q.key);
        return (
          <section key={q.key} aria-label={q.label} className="flex min-h-[180px] flex-col gap-3 rounded-[16px] border border-line bg-bg p-4">
            <div className="flex items-center gap-2">
              <span className={`grid h-8 w-8 place-items-center rounded-[10px] ${q.tone}`}>
                <Icon name={q.icon} className="text-[18px]" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-ink">{q.label}</h2>
                <p className="text-xs text-ink-3">{q.hint}</p>
              </div>
            </div>
            {items.length === 0 ? (
              <p className="text-[13px] text-ink-3">{empty}</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {items.map((t, i) => (
                  <li key={i} className="rounded-[10px] bg-bg-soft px-3 py-2 text-sm text-ink">{t}</li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
