import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { project, levers, runOutLabel } from "./burnRate/model";
import CashChart from "./burnRate/CashChart";
import { money, months as fmtMonths } from "./burnRate/format";
import { card } from "../components/ui";

const LIST_KEY = { fixed: "fixedCosts", variable: "variableCosts" };
const newCostId = () => `c${Date.now()}${Math.floor(Math.random() * 1000)}`;

/** A number input that lets the person clear and retype without snapping to 0. */
function NumberField({ value, onChange, label, prefix, suffix, className = "", ...rest }) {
  const [text, setText] = useState(null); // null: show the stored value
  const shown = text ?? (value === undefined || value === null ? "" : String(value));
  return (
    <span className={`flex items-center gap-1 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-accent-tint)] ${className}`}>
      {prefix && <span className="mono text-sm text-ink-3">{prefix}</span>}
      <input
        type="number"
        inputMode="decimal"
        aria-label={label}
        value={shown}
        onChange={(e) => {
          setText(e.target.value);
          if (e.target.value !== "" && Number.isFinite(Number(e.target.value))) onChange(Number(e.target.value));
        }}
        onBlur={() => setText(null)}
        className="mono w-full min-w-0 border-0 bg-transparent text-right text-sm text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        {...rest}
      />
      {suffix && <span className="mono text-sm text-ink-3">{suffix}</span>}
    </span>
  );
}

function CostList({ kind, title, items, onChange }) {
  const [draft, setDraft] = useState({ label: "", amount: "" });
  const total = items.reduce((s, c) => s + (Number(c?.amount) || 0), 0);
  const update = (id, patch) => onChange(items.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const add = (e) => {
    e.preventDefault();
    const label = draft.label.trim();
    const amount = Number(draft.amount);
    if (!label || !Number.isFinite(amount) || draft.amount === "") return;
    onChange([...items, { id: newCostId(), label, amount }]);
    setDraft({ label: "", amount: "" });
  };
  const formName = `Add a ${kind === "fixed" ? "fixed" : "variable"} cost`;
  return (
    <div className="border-t border-line pt-3">
      <h3 className="mb-1 flex items-baseline justify-between text-sm font-semibold text-ink">
        {title} <span className="mono text-[13px] font-normal text-ink-3">{money(total)}</span>
      </h3>
      <ul>
        {items.map((c, i) => (
          <li key={c.id ?? i} className="grid grid-cols-[1fr_120px_28px] items-center gap-2 border-b border-line py-1.5 text-sm text-ink">
            <span className="truncate">{c.label || "Untitled cost"}</span>
            <NumberField label={`${c.label || "Cost"} amount`} value={c.amount} prefix="$" onChange={(amount) => update(c.id, { amount })} />
            <button
              type="button"
              aria-label={`Remove ${c.label || "this cost"}`}
              onClick={() => onChange(items.filter((x) => x !== c))}
              className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag"
            >
              <Icon name="close" className="text-[17px]" />
            </button>
          </li>
        ))}
      </ul>
      <form aria-label={formName} onSubmit={add} className="mt-2 grid grid-cols-[1fr_120px_28px] items-center gap-2">
        <input
          aria-label="Cost name"
          placeholder={kind === "fixed" ? "e.g. Insurance" : "e.g. Payment fees"}
          value={draft.label}
          onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
          className="min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent"
        />
        <span className="flex items-center gap-1 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 focus-within:border-accent">
          <span className="mono text-sm text-ink-3">$</span>
          <input
            type="number"
            aria-label="Amount a month"
            value={draft.amount}
            onChange={(e) => setDraft((d) => ({ ...d, amount: e.target.value }))}
            className="mono w-full min-w-0 border-0 bg-transparent text-right text-sm outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
        </span>
        <button type="submit" aria-label={formName} className="grid h-7 w-7 place-items-center rounded-md bg-accent-tint text-accent hover:bg-accent hover:text-white">
          <Icon name="add" className="text-[18px]" />
        </button>
      </form>
    </div>
  );
}

function Stat({ label, value, sub }) {
  return (
    <section aria-label={label} className={`${card} p-4`}>
      <p className="text-[13px] text-ink-3">{label}</p>
      <p className="mono mt-0.5 text-[26px] font-bold tracking-[-0.02em] text-ink">{value}</p>
      <p className="mt-0.5 text-xs text-ink-3">{sub}</p>
    </section>
  );
}

export default function BurnRate() {
  const { id } = useParams();
  const { loading, notFound, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });

  if (loading || notFound || !data) return <FramePlaceholder tool="burn_rate" loading={loading} />;

  const p = project(data);
  const runOut = runOutLabel(p.runwayMonths);
  const moves = levers(data);
  const top = moves[0];
  const maxGain = Math.max(...moves.filter((m) => Number.isFinite(m.gainMonths)).map((m) => m.gainMonths), 1);
  const burning = Number.isFinite(p.runwayMonths);
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setList = (kind) => (items) => update((d) => ({ ...d, [LIST_KEY[kind]]: items }));
  const list = (v) => (Array.isArray(v) ? v : []);

  return (
    <FrameworkFrame tool="burn_rate" title={title} saveState={saveState} onRename={rename} onRetry={retry} data={data}>
      <div className="p-4 md:p-5">
        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_1fr]">
          <section aria-label="Runway" className="relative overflow-hidden rounded-[16px] border border-ink bg-ink p-4 text-white sm:col-span-2 xl:col-span-1">
            <span aria-hidden="true" className="absolute -right-16 -top-16 h-52 w-52 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(68,76,231,.55), transparent)" }} />
            <p className="relative text-[13px] text-glow-1">Runway</p>
            {burning ? (
              <>
                <p className="relative mt-0.5 text-[40px] font-extrabold leading-tight tracking-[-0.03em]">
                  {p.runwayMonths.toFixed(1)} <span className="text-lg font-semibold">months</span>
                </p>
                <p className="relative text-xs text-line-2">
                  Cash runs out in <b className="text-white">{runOut}</b> at today's numbers
                </p>
              </>
            ) : (
              <>
                <p className="relative mt-1 text-2xl font-extrabold tracking-[-0.02em]">You're not burning cash</p>
                <p className="relative text-xs text-line-2">Revenue covers your monthly costs.</p>
              </>
            )}
          </section>
          <Stat label="Net burn" value={money(Math.max(0, p.netBurn))} sub="a month" />
          <Stat label="Revenue" value={money(p.revenue)} sub={p.growthPct ? `a month, +${p.growthPct}% each month` : "a month"} />
          <Stat label="Costs" value={money(p.costs)} sub="a month" />
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          <div className={`${card} flex flex-col gap-3 p-4`}>
            <h2 className="text-[15px] font-semibold text-ink">Your numbers</h2>
            <label className="grid grid-cols-[1fr_150px] items-center gap-2 text-sm text-ink">
              <span>Cash in the bank <small className="block text-xs text-ink-3">today</small></span>
              <NumberField label="Cash in the bank today" value={data.cashBalance} prefix="$" onChange={(cashBalance) => set({ cashBalance })} />
            </label>
            <label className="grid grid-cols-[1fr_150px] items-center gap-2 text-sm text-ink">
              <span>Monthly revenue</span>
              <NumberField label="Monthly revenue" value={data.monthlyRevenue} prefix="$" onChange={(monthlyRevenue) => set({ monthlyRevenue })} />
            </label>
            <label className="grid grid-cols-[1fr_150px] items-center gap-2 text-sm text-ink">
              <span>Revenue growth <small className="block text-xs text-ink-3">a month, from your last 3 months</small></span>
              <NumberField label="Revenue growth a month" value={data.revenueGrowthPct ?? 0} suffix="%" step="0.5" onChange={(revenueGrowthPct) => set({ revenueGrowthPct })} />
            </label>
            <CostList kind="fixed" title="Fixed costs" items={list(data.fixedCosts)} onChange={setList("fixed")} />
            <CostList kind="variable" title="Costs that change with sales" items={list(data.variableCosts)} onChange={setList("variable")} />
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <section className={`${card} p-4`} aria-labelledby="chart-heading">
              <h2 id="chart-heading" className="text-[15px] font-semibold text-ink">Cash in the bank, next 18 months</h2>
              {top && <p className="mb-2 text-xs text-ink-3">Dashed line: if you also {top.label.charAt(0).toLowerCase() + top.label.slice(1)}</p>}
              <CashChart
                series={p.series}
                altSeries={top ? project(top.data).series : null}
                altLabel={top?.label}
                runwayMonths={p.runwayMonths}
                runOutText={runOut}
              />
            </section>
            <section className={`${card} p-4`} aria-labelledby="levers-heading">
              <h2 id="levers-heading" className="mb-1 text-[15px] font-semibold text-ink">What moves your runway most</h2>
              {moves.length === 0 ? (
                <p className="text-sm text-ink-2">
                  {burning ? "Add your costs to see which changes buy the most time." : "Nothing to fix here: you're not running down your cash."}
                </p>
              ) : (
                <ul aria-label="What moves your runway most">
                  {moves.slice(0, 5).map((m) => (
                    <li key={m.label} className="grid grid-cols-[minmax(0,1fr)_minmax(60px,1fr)_80px] items-center gap-3 py-1.5 text-sm text-ink">
                      <span>{m.label}</span>
                      <span className="h-2.5 overflow-hidden rounded-md bg-bg-soft" aria-hidden="true">
                        <i className="block h-full rounded-md bg-success" style={{ width: `${Number.isFinite(m.gainMonths) ? Math.max(6, (m.gainMonths / maxGain) * 100) : 100}%` }} />
                      </span>
                      <span className="mono text-right text-[13px] font-medium text-success-ink">
                        {Number.isFinite(m.gainMonths) ? `+${fmtMonths(m.gainMonths)}` : "No run-out"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </FrameworkFrame>
  );
}
