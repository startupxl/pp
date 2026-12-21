import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, NumberField, Stat } from "../components/blocks";
import { card } from "../components/ui";
import { money } from "./burnRate/format";
import { computeEconomics } from "./unitEconomics/model";

const READ = {
  Excellent: "Each customer is worth five times what they cost. You can spend more to grow.",
  Healthy: "Above the 3 to 1 rule of thumb. More marketing spend should pay back.",
  Moderate: "Below 3 to 1. Lower the cost to acquire or keep customers longer before scaling.",
  "At risk": "Customers cost about as much as they're worth. Fix this before spending more.",
};

function Field({ label, hint, children }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[13px] font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="text-xs text-ink-3">{hint}</span>}
    </label>
  );
}

export default function UnitEconomics() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });

  if (loading || notFound || !data) return <FramePlaceholder tool="unit_economics" loading={loading} error={error} onRetry={reload} />;

  const e = computeEconomics(data);
  const set = (key) => (v) => update((d) => ({ ...d, [key]: v }));
  const hasInputs = Number(data.aov) > 0 && Number(data.monthlySpend) > 0;

  return (
    <FrameworkFrame tool="unit_economics" title={title} saveState={saveState} onRename={rename} onRetry={retry} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <AnswerCard label="LTV to CAC" value={hasInputs && e.ratio > 0 ? `${e.ratio.toFixed(1)} to 1` : "—"} sub={hasInputs ? `${e.status}. ${READ[e.status]}` : "Add order value and marketing spend to see the ratio."} className="sm:col-span-2 xl:col-span-1" />
          <Stat label="Lifetime value" value={money(e.ltv)} sub={Number(data.churnPct) > 0 ? "revenue per customer before they leave" : "100 months, as churn is 0"} />
          <Stat label="Cost to acquire" value={money(e.cac)} sub={e.noCustomers ? "Add new customers a month for a real CAC" : "marketing spend per new customer"} />
          <Stat label="Payback" value={e.paybackMonths === null ? "—" : `${e.paybackMonths.toFixed(1)} mo`} sub="months to earn back the cost" />
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <section aria-labelledby="ue-in" className={`${card} flex flex-col gap-3 p-4`}>
            <h2 id="ue-in" className="text-[15px] font-semibold text-ink">Your numbers</h2>
            <Field label="Revenue per customer a month" hint="Average order or subscription value">
              <NumberField label="Revenue per customer a month" prefix="$" value={data.aov ?? ""} onChange={set("aov")} min={0} />
            </Field>
            <Field label="Monthly churn" hint="Share of customers who leave each month">
              <NumberField label="Monthly churn" suffix="%" value={data.churnPct ?? ""} onChange={set("churnPct")} min={0} max={100} step="0.1" />
            </Field>
            <Field label="Marketing spend a month" hint="Include salaries and tools, not just ads">
              <NumberField label="Marketing spend a month" prefix="$" value={data.monthlySpend ?? ""} onChange={set("monthlySpend")} min={0} />
            </Field>
            <Field label="New customers a month">
              <NumberField label="New customers a month" value={data.newCustomers ?? ""} onChange={set("newCustomers")} min={0} />
            </Field>
          </section>

          <div className="flex min-w-0 flex-col gap-4">
            <section aria-labelledby="ue-pay" className={`${card} p-4`}>
              <h2 id="ue-pay" className="mb-3 text-[15px] font-semibold text-ink">How fast a customer pays back</h2>
              <ol className="flex flex-col gap-2">
                {e.payback.map((p) => (
                  <li key={p.month} className="grid grid-cols-[72px_1fr_48px] items-center gap-2 text-sm">
                    <span className="text-ink-3">Month {p.month}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-bg-soft" aria-hidden="true">
                      <span className={`block h-full rounded-full ${p.recouped ? "bg-success" : "bg-accent"}`} style={{ width: `${Math.round(p.fraction * 100)}%` }} />
                    </span>
                    <span className={`mono text-right text-xs ${p.recouped ? "text-success-ink" : "text-ink-2"}`}>{p.recouped ? "Paid" : `${Math.round(p.fraction * 100)}%`}</span>
                  </li>
                ))}
              </ol>
            </section>
            <section aria-labelledby="ue-next" className={`${card} p-4`}>
              <h2 id="ue-next" className="mb-2 text-[15px] font-semibold text-ink">What moves it</h2>
              <ul className="flex flex-col gap-1.5 text-sm text-ink-2">
                <li className="flex gap-2"><Icon name="arrow_forward" className="mt-0.5 text-[16px] text-accent" />{e.ratio >= 3 ? "Above 3 to 1: more marketing spend should pay back." : "Below 3 to 1: lower what a customer costs to win, or keep them longer, before you spend more."}</li>
                <li className="flex gap-2"><Icon name="arrow_forward" className="mt-0.5 text-[16px] text-accent" />{e.retentionDelta !== null ? `Cutting churn by 1 point adds about ${money(e.retentionDelta)} of lifetime value per customer.` : "Churn is already 1% or less, so retention is a small lever here."}</li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </FrameworkFrame>
  );
}
