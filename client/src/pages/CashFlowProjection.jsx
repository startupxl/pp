import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { card, btn, btnSm } from "../components/ui";
import { AnswerCard, NumberField, Stat, LineField, EmptyHint } from "../components/blocks";
import { money } from "../lib/format";
import { num } from "../lib/num";
import { analyzeCashFlow, withDefaults, STATUS_TEXT } from "./cashFlow/model";

const COACH_ACTIONS = [
  { type: "add_month", label: "Add this month", payload: '{"label": "the month name", "inflow": 0, "outflow": 0}' },
];

const STATUS_STYLE = {
  Healthy: "bg-success-tint text-success-ink",
  Stable: "bg-warn-tint text-ink",
  Alert: "bg-flag-tint text-flag",
};

const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const list = (v) => (Array.isArray(v) ? v : []);
const signed = (n) => `${n > 0 ? "+" : ""}${money(n)}`;

function AddMonth({ onAdd }) {
  const [draft, setDraft] = useState({ label: "", inflow: "", outflow: "" });
  return (
    <form
      aria-label="Add a month"
      onSubmit={(e) => {
        e.preventDefault();
        if (!draft.label.trim()) return;
        onAdd({ label: draft.label.trim(), inflow: num(draft.inflow), outflow: num(draft.outflow) });
        setDraft({ label: "", inflow: "", outflow: "" });
      }}
      className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_140px_140px_auto]"
    >
      <input aria-label="New month" placeholder="e.g. Jan" value={draft.label} onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))} className={`${field} col-span-2 sm:col-span-1`} />
      <NumberField label="New month, money in" prefix="$" value={draft.inflow} keepString onChange={(inflow) => setDraft((d) => ({ ...d, inflow }))} />
      <NumberField label="New month, money out" prefix="$" value={draft.outflow} keepString onChange={(outflow) => setDraft((d) => ({ ...d, outflow }))} />
      <button type="submit" className={`${btn} ${btnSm} col-span-2 justify-center sm:col-span-1`}>
        <Icon name="add" className="text-[16px]" /> Add month
      </button>
    </form>
  );
}

function Months({ rows, onSet, onRemove }) {
  if (rows.length === 0) return <EmptyHint example="Aug: $14,500 in, $11,200 out">Add your first month below.</EmptyHint>;
  return (
    <ul aria-label="Months" className="flex flex-col divide-y divide-line">
      {rows.map((r, i) => {
        const name = String(r.label ?? "").trim() || `Month ${i + 1}`;
        return (
          <li key={i} className="grid grid-cols-2 items-center gap-2 py-2.5 md:grid-cols-[minmax(0,1fr)_130px_130px_100px_110px_minmax(0,170px)_32px]">
            <div className="col-span-2 flex min-w-0 items-center gap-2 md:col-span-1">
              <LineField label={`Month ${i + 1}`} value={String(r.label ?? "")} onChange={(label) => onSet(i, { label })} className="w-0 flex-1" />
              {r.forecast && <span className="rounded-full bg-accent-tint px-2 py-0.5 text-xs font-medium text-accent">Forecast</span>}
            </div>
            <div className="min-w-0">
              <span className="mb-0.5 block text-xs text-ink-3 md:hidden" aria-hidden="true">Money in</span>
              <NumberField label={`Money in, ${name}`} prefix="$" value={r.stored.inflow} onChange={(inflow) => onSet(i, { inflow })} />
            </div>
            <div className="min-w-0">
              <span className="mb-0.5 block text-xs text-ink-3 md:hidden" aria-hidden="true">Money out</span>
              <NumberField label={`Money out, ${name}`} prefix="$" value={r.stored.outflow} onChange={(outflow) => onSet(i, { outflow })} />
            </div>
            <p className="mono text-sm text-ink-2 md:text-right">
              <span className="font-sans text-xs text-ink-3 md:sr-only">Net </span>
              {signed(r.net)}
            </p>
            <p className="mono text-sm font-semibold text-ink md:text-right">
              <span className="font-sans text-xs font-normal text-ink-3 md:sr-only">Balance </span>
              {money(r.balance)}
            </p>
            <span className={`w-fit rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[r.status]}`}>{STATUS_TEXT[r.status]}</span>
            <button
              type="button"
              aria-label={`Remove month ${i + 1}`}
              onClick={() => onRemove(i)}
              className="grid h-8 w-8 place-items-center justify-self-end rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag"
            >
              <Icon name="close" className="text-[17px]" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function CashFlowProjection() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="cash_flow_projection" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeCashFlow(data);
  const stored = list(data.months);
  const rows = a.rows.map((r, i) => ({ ...r, stored: stored[i] || {} }));
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setMonth = (i, patch) => update((d) => ({ ...d, months: list(d.months).map((m, j) => (j === i ? { ...m, ...patch } : m)) }));
  const removeMonth = (i) => update((d) => ({ ...d, months: list(d.months).filter((_, j) => j !== i) }));
  const addMonth = (m) => update((d) => ({ ...d, months: [...list(d.months), { id: `m${Date.now()}`, ...m, forecast: true }] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_month") return false;
    const p = s.action.payload || {};
    const label = coachText(p.label);
    const inflow = coachNumber(p.inflow, 0);
    const outflow = coachNumber(p.outflow, 0);
    if (!label || inflow === null || outflow === null) return false;
    addMonth({ label, inflow, outflow });
    return true;
  }

  const low = a.lowCashRow;
  const changeText = !Number.isFinite(a.baseRunway) || !Number.isFinite(a.adjustedRunway) ? null : `${a.runwayImpactMonths > 0 ? "+" : ""}${a.runwayImpactMonths.toFixed(1)} months`;

  return (
    <FrameworkFrame
      tool="cash_flow_projection"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
          {low ? (
            <AnswerCard
              label="Cash outlook"
              value={`Below your floor in ${String(low.label ?? "").trim() || "a month"}`}
              valueClassName="text-[24px]"
              sub={`Balance ${money(low.balance)} against a floor of ${money(a.threshold)}.`}
              className="sm:col-span-3 xl:col-span-1"
            />
          ) : (
            <AnswerCard
              label="Cash outlook"
              value={money(a.endingBalance)}
              sub={rows.length ? `Ending balance. Stays above your ${money(a.threshold)} floor every month.` : "Add a month to see where your cash is heading."}
              className="sm:col-span-3 xl:col-span-1"
            />
          )}
          <Stat label="Average in" value={money(a.avgInflow)} sub="a month" />
          <Stat label="Average out" value={money(a.avgOutflow)} sub="a month" />
          <Stat label="Ending balance" value={money(a.endingBalance)} sub={rows.length ? `after ${String(rows.at(-1).label ?? "").trim() || "the last month"}` : undefined} />
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section className={`${card} min-w-0 p-4`} aria-labelledby="cf-months">
            <div className="mb-2 flex flex-wrap items-end gap-3">
              <h2 id="cf-months" className="mr-auto text-[15px] font-bold text-ink">Month by month</h2>
              <label className="flex items-center gap-2 text-sm text-ink-2">
                Starting balance
                <NumberField label="Starting balance" prefix="$" value={data.startingBalance} onChange={(startingBalance) => set({ startingBalance })} className="w-36" />
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-2">
                Low-cash floor
                <NumberField label="Low-cash floor" prefix="$" value={data.lowCashThreshold} onChange={(lowCashThreshold) => set({ lowCashThreshold })} className="w-32" />
              </label>
            </div>
            <div className="hidden grid-cols-[minmax(0,1fr)_130px_130px_100px_110px_minmax(0,170px)_32px] gap-2 border-b border-line pb-1.5 text-xs text-ink-3 md:grid" aria-hidden="true">
              <span>Month</span>
              <span>Money in</span>
              <span>Money out</span>
              <span className="text-right">Net</span>
              <span className="text-right">Balance</span>
              <span>Status</span>
              <span />
            </div>
            <Months rows={rows} onSet={setMonth} onRemove={removeMonth} />
            <AddMonth onAdd={addMonth} />
          </section>

          <section aria-label="What if" className={`${card} flex flex-col gap-3 p-4`}>
            <h2 className="text-[15px] font-bold text-ink">What if</h2>
            <p className="text-[13px] text-ink-3">Test how a late-paying customer or a cost rise changes your runway.</p>
            <label className="grid grid-cols-[1fr_110px] items-center gap-2 text-sm text-ink">
              Customers pay late by
              <NumberField label="Customers pay late by (days)" suffix="days" value={data.paymentDelayDays} min="0" onChange={(paymentDelayDays) => set({ paymentDelayDays })} />
            </label>
            <label className="grid grid-cols-[1fr_110px] items-center gap-2 text-sm text-ink">
              Costs go up by
              <NumberField label="Costs go up by (%)" suffix="%" value={data.costIncreasePct} min="0" onChange={(costIncreasePct) => set({ costIncreasePct })} />
            </label>
            <dl className="flex flex-col gap-2 border-t border-line pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-2">Runway with these changes</dt>
                <dd className="mono font-semibold text-ink">{Number.isFinite(a.adjustedRunway) ? `${Math.max(0, a.adjustedRunway).toFixed(1)} months` : "No run-out"}</dd>
              </div>
              {changeText && (
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-2">Runway changes by</dt>
                  <dd className="mono font-semibold text-ink">{changeText}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-ink-2">Keep at least</dt>
                <dd className="mono font-semibold text-ink">{money(a.minReserve)} in reserve</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
