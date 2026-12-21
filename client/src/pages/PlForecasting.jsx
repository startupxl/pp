import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { card } from "../components/ui";
import { AnswerCard, ItemList, NumberField, Stat } from "../components/blocks";
import { money } from "../lib/format";
import { analyzePl, scenarioKey, withDefaults, SCENARIOS } from "./plForecast/model";

const COACH_ACTIONS = [
  { type: "add_line", label: "Add this line", payload: '{"kind": "revenue or expense", "label": "what it is", "amount": 0}' },
];

const LINE_FIELDS = [
  { key: "label", label: "Name", type: "text", placeholder: "e.g. Subscriptions" },
  { key: "amount", label: "Amount", type: "number", prefix: "$", width: "w-36 flex-none" },
];

const HEALTH_TEXT = { High: "on target", Moderate: "close to target", Low: "below target" };
const KIND_KEY = { revenue: "revenueLines", expense: "expenseLines" };
const list = (v) => (Array.isArray(v) ? v : []);

function ForecastChart({ months, max }) {
  const first = months[0];
  const last = months.at(-1);
  return (
    <figure className="m-0">
      <div
        role="img"
        aria-label={`Monthly revenue and costs. Month 1 revenue ${money(first.revenue)}, costs ${money(first.expense)}. Month 12 revenue ${money(last.revenue)}, costs ${money(last.expense)}.`}
        className="flex h-44 items-end gap-1 border-b border-line sm:gap-2"
      >
        {months.map((m, i) => (
          <div key={i} className="flex h-full min-w-0 flex-1 items-end justify-center gap-[2px]">
            <span className="w-1/2 max-w-4 rounded-t-[3px] bg-accent" style={{ height: `${Math.max(1, (m.revenue / max) * 100)}%` }} />
            <span className="w-1/2 max-w-4 rounded-t-[3px] bg-line-2" style={{ height: `${Math.max(1, (m.expense / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-center text-[11px] text-ink-3 sm:gap-2" aria-hidden="true">
        {months.map((_, i) => (
          <span key={i} className="min-w-0 flex-1">{i + 1}</span>
        ))}
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-3">
        <span>Month</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-accent" aria-hidden="true" /> Revenue</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-line-2" aria-hidden="true" /> Costs</span>
      </figcaption>
    </figure>
  );
}

export default function PlForecasting() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="pl_forecasting" loading={loading} error={error} onRetry={reload} />;

  const a = analyzePl(data);
  const current = scenarioKey(data);
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setLines = (key) => (items) => update((d) => ({ ...d, [key]: items }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_line") return false;
    const p = s.action.payload || {};
    const key = typeof p.kind === "string" && Object.hasOwn(KIND_KEY, p.kind) ? KIND_KEY[p.kind] : null;
    const label = coachText(p.label);
    const amount = coachNumber(p.amount, 0);
    if (!key || !label || amount === null) return false;
    update((d) => ({ ...d, [key]: [...list(d[key]), { id: `${key[0]}${Date.now()}`, label, amount }] }));
    return true;
  }

  return (
    <FrameworkFrame
      tool="pl_forecasting"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr]">
          <AnswerCard
            label="Net margin"
            value={`${a.margin.toFixed(1)}%`}
            sub={`Target ${a.targetMargin}%: ${HEALTH_TEXT[a.health]}. Over the next 12 months.`}
            className="sm:col-span-2 xl:col-span-1"
          />
          <Stat label="Revenue, next 12 months" value={money(a.annualRevenue)} sub={`${money(a.revenueBase)} this month`} />
          <Stat label="Profit before tax, next 12 months" value={money(a.ebitda)} sub={`${money(a.annualExpense)} in costs`} />
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <section className={`${card} p-4`} aria-labelledby="pl-chart">
              <h2 id="pl-chart" className="mb-3 text-[15px] font-bold text-ink">Revenue and costs, month by month</h2>
              <ForecastChart months={a.months} max={a.maxMonthly} />
            </section>
            <section className={`${card} p-4`} aria-labelledby="pl-scenario">
              <h2 id="pl-scenario" className="text-[15px] font-bold text-ink">Growth scenario</h2>
              <p className="mb-2 text-[13px] text-ink-3">Costs grow at less than half the revenue rate.</p>
              <div role="radiogroup" aria-labelledby="pl-scenario" className="grid gap-2 sm:grid-cols-3">
                {Object.entries(SCENARIOS).map(([key, s]) => (
                  <label
                    key={key}
                    className={`flex cursor-pointer items-start gap-2 rounded-[12px] border p-3 text-sm ${current === key ? "border-accent bg-accent-tint" : "border-line hover:border-line-2"}`}
                  >
                    <input type="radio" name="pl-scenario" value={key} checked={current === key} onChange={() => set({ scenario: key })} className="mt-1 accent-[var(--color-accent)]" />
                    <span>
                      <span className="block font-semibold text-ink">{s.label}</span>
                      <span className="block text-[13px] text-ink-2">{s.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          </div>

          <section className={`${card} flex min-w-0 flex-col gap-4 p-4`} aria-labelledby="pl-lines">
            <h2 id="pl-lines" className="text-[15px] font-bold text-ink">This month's numbers</h2>
            <div>
              <h3 className="mb-1.5 flex justify-between text-sm font-semibold text-ink">
                Revenue <span className="mono font-normal text-ink-3">{money(a.revenueBase)}</span>
              </h3>
              <ItemList label="Revenue" itemLabel="revenue line" items={list(data.revenueLines)} onChange={setLines("revenueLines")} fields={LINE_FIELDS} nameKey="label" idPrefix="r" addLabel="Add revenue" empty="No revenue yet." />
            </div>
            <div>
              <h3 className="mb-1.5 flex justify-between text-sm font-semibold text-ink">
                Costs <span className="mono font-normal text-ink-3">{money(a.expenseBase)}</span>
              </h3>
              <ItemList label="Costs" itemLabel="cost line" items={list(data.expenseLines)} onChange={setLines("expenseLines")} fields={LINE_FIELDS} nameKey="label" idPrefix="e" addLabel="Add cost" empty="No costs yet." />
            </div>
            <label className="flex items-center justify-between gap-3 border-t border-line pt-3 text-sm text-ink">
              Target margin
              <NumberField label="Target margin" suffix="%" value={data.targetMargin} onChange={(targetMargin) => set({ targetMargin })} className="w-28" />
            </label>
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
