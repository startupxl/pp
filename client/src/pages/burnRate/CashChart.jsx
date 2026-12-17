import { money, shortMoney } from "./format";

const W = 600;
const H = 230;
const L = 48; // left gutter for axis labels
const R = 590;
const TOP = 20;
const BASE = 196;

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => n <= s) ?? 10) * p;
}

/**
 * Cash in the bank by month. Solid accent line: today's plan. Dashed: the top
 * lever applied. A flag-coloured dot marks the month cash runs out.
 */
export default function CashChart({ series, altSeries, runwayMonths, runOutText, altLabel }) {
  const months = series.length - 1;
  const top = niceMax(Math.max(...series, ...(altSeries || [0])));
  const x = (m) => L + (m / months) * (R - L);
  const y = (v) => BASE - (Math.max(0, v) / top) * (BASE - TOP);
  const path = (s) => s.map((v, m) => `${m ? "L" : "M"}${x(m).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const ticks = [0, 1 / 3, 2 / 3, 1].map((f) => top * f);
  const runsOut = Number.isFinite(runwayMonths) && runwayMonths <= months;
  const summary = runsOut
    ? `Cash falls from ${money(series[0])} to $0 in about ${runwayMonths.toFixed(1)} months${runOutText ? `, in ${runOutText}` : ""}.`
    : `Cash goes from ${money(series[0])} to ${money(series.at(-1))} over ${months} months without running out.`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="h-auto w-full" fill="none">
      <g stroke="var(--color-line)">
        {ticks.slice(1).map((t) => (
          <path key={t} d={`M${L} ${y(t)}H${R}`} />
        ))}
      </g>
      <g fontFamily="IBM Plex Mono, monospace" fontSize="11" fill="var(--color-ink-3)">
        {ticks.map((t) => (
          <text key={t} x={L - 8} y={y(t) + 4} textAnchor="end">{shortMoney(t)}</text>
        ))}
        <text x={L} y={222}>Now</text>
        <text x={x(months / 2)} y={222} textAnchor="middle">Month {Math.round(months / 2)}</text>
        <text x={R} y={222} textAnchor="end">Month {months}</text>
      </g>
      <path d={`M${L} ${BASE}H${R}`} stroke="var(--color-line-2)" />
      {altSeries && (
        <path d={path(altSeries)} stroke="var(--color-accent)" strokeWidth="2" strokeDasharray="5 5" opacity=".55">
          {altLabel && <title>{altLabel}</title>}
        </path>
      )}
      <path d={path(series)} stroke="var(--color-accent)" strokeWidth="2.5" strokeLinejoin="round" />
      {runsOut && (
        <>
          <circle cx={x(runwayMonths)} cy={BASE} r="5" fill="var(--color-flag)" />
          {runOutText && (
            <text
              x={Math.min(x(runwayMonths), R - 30)}
              y={BASE - 11}
              textAnchor="middle"
              fontFamily="Inter Variable, Inter, sans-serif"
              fontSize="12"
              fontWeight="600"
              fill="var(--color-flag)"
            >
              {runOutText}
            </text>
          )}
        </>
      )}
    </svg>
  );
}
