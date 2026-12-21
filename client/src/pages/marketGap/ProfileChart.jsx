import { useEffect, useRef, useState } from "react";

const H = 250;
const LEFT = 30;
const RIGHT = 14;
const TOP = 12;
const BASE = 216;
const TICKS = [0, 5, 10];

// Your plan is the story: the one heavy solid line. Rivals share a quiet ink and
// are told apart by dash and marker, so nothing depends on colour alone.
const PLAN = { color: "var(--color-accent)", width: 3, shape: "circle" };
const TODAY = { color: "var(--color-accent)", width: 2, dash: "6 5", shape: "ring" };
const RIVALS = [
  { shape: "square", dash: "2 4" },
  { shape: "triangle", dash: "10 4" },
  { shape: "diamond", dash: "10 4 2 4" },
];
// A stored fourth rival or more: same markers, longer dashes.
const rivalStyle = (i) => {
  const base = RIVALS[i % RIVALS.length];
  return { color: "var(--color-ink-3)", width: 1.75, ...base, dash: i < RIVALS.length ? base.dash : `${14 + 4 * i} 4` };
};

function Mark({ shape, x, y, color, ...rest }) {
  const props = { fill: color, stroke: "var(--color-bg)", strokeWidth: 1.5, "data-shape": shape, ...rest };
  if (shape === "square") return <rect x={x - 4.5} y={y - 4.5} width="9" height="9" {...props} />;
  if (shape === "triangle") return <path d={`M${x} ${y - 6}L${x + 5.5} ${y + 4.5}H${x - 5.5}Z`} {...props} />;
  if (shape === "diamond") return <path d={`M${x} ${y - 6}L${x + 6} ${y}L${x} ${y + 6}L${x - 6} ${y}Z`} {...props} />;
  if (shape === "ring") return <circle cx={x} cy={y} r="4" {...props} fill="var(--color-bg)" stroke={color} strokeWidth="2" />;
  if (shape === "halo") return <circle cx={x} cy={y} r="9" {...props} fill="none" stroke={color} strokeWidth="2" />;
  return <circle cx={x} cy={y} r="5.5" {...props} />;
}

/** Draws at the width it's given, so labels keep their size on a phone. */
function useWidth(ref) {
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => entry && setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

/** Scores across the factors, numbered to match the list: your plan, you today, and each rival. Takes the analyzed factors. */
export default function ProfileChart({ factors, rivals }) {
  const ref = useRef(null);
  const width = useWidth(ref);
  const [picked, setPicked] = useState(null);

  const step = (width - LEFT - RIGHT) / factors.length;
  const x = (i) => LEFT + step * (i + 0.5);
  const y = (v) => BASE - (v / 10) * (BASE - TOP);

  const series = [
    { key: "plan", name: "Your plan", values: factors.map((f) => f.plan), ...PLAN },
    { key: "today", name: "You today", values: factors.map((f) => f.you), ...TODAY },
    ...rivals.map((name, r) => ({ key: `rival-${r}`, name, values: factors.map((f) => f.rivals[r] ?? null), ...rivalStyle(r) })),
  ];
  // A missing score breaks the line instead of dropping it to 0.
  const path = (values) =>
    values.map((v, i) => (v === null ? "" : `${i && values[i - 1] !== null ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)).join(" ").trim();
  const drawn = [...series.slice(2), series[1], series[0]]; // the plan's line goes on top
  const marks = [...series.slice(2), series[0], series[1]]; // where today equals the plan, today's ring goes around the plan's dot
  const around = (key, i) => key === "today" && factors[i].you === factors[i].plan;
  const active = picked === null ? null : factors[picked];
  const today = factors.filter((f) => f.apartToday).length;
  const plan = factors.filter((f) => f.apartPlan).length;

  return (
    <div>
      <ul aria-label="Lines on the chart" className="mb-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-2">
        {series.map((s) => (
          <li key={s.key} className="flex min-w-0 items-center gap-1.5">
            <svg width="30" height="14" viewBox="0 0 30 14" aria-hidden="true" className="flex-none">
              <path d="M1 7H29" stroke={s.color} strokeWidth={s.width} strokeDasharray={s.dash} />
              <Mark shape={s.shape} x={15} y={7} color={s.color} />
            </svg>
            <span className="min-w-0 break-words">{s.name}</span>
          </li>
        ))}
      </ul>
      <div ref={ref}>
        <svg
          width={width}
          height={H}
          viewBox={`0 0 ${width} ${H}`}
          role="img"
          aria-label={`Scores from 0 to 10 on ${factors.length} factors. You stand apart from every rival you've scored on ${today} today and ${plan} in your plan.`}
          className="block max-w-full"
          fill="none"
          onMouseLeave={() => setPicked(null)}
        >
          {TICKS.map((t) => (
            <g key={t}>
              <path d={`M${LEFT} ${y(t)}H${width - RIGHT}`} stroke={t ? "var(--color-line)" : "var(--color-line-2)"} />
              <text x={LEFT - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--color-ink-3)" fontFamily="IBM Plex Mono, monospace">{t}</text>
            </g>
          ))}
          {active && <path d={`M${x(picked)} ${TOP - 6}V${BASE}`} stroke="var(--color-line-2)" />}
          {drawn.map((s) => (
            <path key={s.key} data-line={s.key} d={path(s.values)} stroke={s.color} strokeWidth={s.width} strokeDasharray={s.dash} strokeLinejoin="round" />
          ))}
          {marks.map((s) => s.values.map((v, i) => v !== null && <Mark key={`${s.key}-${i}`} data-mark={s.key} shape={around(s.key, i) ? "halo" : s.shape} x={x(i)} y={y(v)} color={s.color} />))}
          {factors.map((f, i) => (
            <g key={i}>
              <text data-tick x={x(i)} y={H - 12} textAnchor="middle" fontSize="12" fontWeight={picked === i ? 700 : 400} fill="var(--color-ink-2)" fontFamily="IBM Plex Mono, monospace">{i + 1}</text>
              <rect data-hit={i} x={LEFT + step * i} y="0" width={step} height={H} fill="transparent" onMouseEnter={() => setPicked(i)} onClick={() => setPicked(i)} />
            </g>
          ))}
        </svg>
      </div>
      <p className="min-h-10 text-[13px] text-ink-2">
        {active ? (
          <>
            <b className="text-ink">{`${picked + 1}. ${active.name || `Factor ${picked + 1}`}`}</b>
            {`: ${series.map((s) => `${s.key === "plan" ? "your plan" : s.key === "today" ? "you today" : s.name} ${s.values[picked] ?? "not scored"}`).join(", ")}.`}
          </>
        ) : (
          <>
            The numbers match the list below. <span className="in-[[inert]]:hidden print:hidden">Point at one, or tap it, to read its scores.</span>
          </>
        )}
      </p>
    </div>
  );
}
