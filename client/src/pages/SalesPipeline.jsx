import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { useKeepFocus } from "../hooks/useKeepFocus";
import { card, btn, btnSm, field } from "../components/ui";
import { AnswerCard, LineField, NumberField, RemoveButton, SelectField } from "../components/blocks";
import { coachNumber, coachText } from "../lib/coach";
import { money } from "../lib/format";
import { clamp, num } from "../lib/num";
import { STAGES, analyzePipeline, isStage, withDefaults } from "./salesPipeline/model";

const COACH_ACTIONS = [
  { type: "add_deal", label: "Add this deal", payload: '{"name": "the deal", "value": 0, "stage": "discovery|qualified|proposal|negotiation|closed", "winProb": 0-100}' },
];

const OPTIONS = STAGES.map((s) => ({ value: s.id, label: s.label }));
const list = (v) => (Array.isArray(v) ? v : []);

function Deal({ deal, onChange, onMove, onRemove }) {
  const n = deal.index + 1;
  return (
    <li className="flex flex-col gap-2 rounded-[12px] border border-line bg-bg p-2.5">
      <div className="flex items-start gap-1">
        <LineField label={`Deal ${n}`} value={String(deal.name ?? "")} placeholder="Name the deal" onChange={(name) => onChange({ name })} className="flex-1 font-semibold" />
        <RemoveButton label={`Remove deal ${n}`} onClick={onRemove} />
      </div>
      <div className="grid grid-cols-2 gap-2 min-[87.5rem]:grid-cols-1">
        <div>
          <p aria-hidden="true" className="mb-1 text-xs text-ink-3">Value</p>
          <NumberField label={`Value, deal ${n}`} prefix="$" min="0" value={deal.value} onChange={(value) => onChange({ value })} />
        </div>
        <div>
          <p aria-hidden="true" className="mb-1 text-xs text-ink-3">Chance to close</p>
          <NumberField label={`Chance to close, deal ${n}`} suffix="%" min="0" max="100" value={deal.winProb} onChange={(v) => onChange({ winProb: clamp(v, 0, 100) })} />
        </div>
      </div>
      <SelectField id={`deal-stage-${deal.index}`} label={`Stage, deal ${n}`} value={deal.stage} options={OPTIONS} onChange={onMove} />
    </li>
  );
}

function AddDeal({ onAdd }) {
  const [d, setD] = useState({ name: "", value: "" });
  return (
    <form
      aria-label="Add a deal"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.name.trim()) return;
        onAdd({ name: d.name.trim(), stage: "discovery", value: num(d.value), winProb: 20 });
        setD({ name: "", value: "" });
      }}
      className={`${card} grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_160px_auto]`}
    >
      <input aria-label="New deal" placeholder="New deal, e.g. Harbor Health" value={d.name} onChange={(e) => setD((v) => ({ ...v, name: e.target.value }))} className={field} />
      <NumberField label="New deal, value" prefix="$" placeholder="Value" min="0" value={d.value} keepString onChange={(value) => setD((v) => ({ ...v, value }))} />
      <button type="submit" className={`${btn} ${btnSm}`}>
        <Icon name="add" className="text-[16px]" /> Add deal
      </button>
    </form>
  );
}

export default function SalesPipeline() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });
  const keepFocus = useKeepFocus();

  if (loading || notFound || !data) return <FramePlaceholder tool="sales_pipeline" loading={loading} error={error} onRetry={reload} />;

  const a = analyzePipeline(data);
  const setAt = (i, patch) => update((d) => ({ ...d, deals: list(d.deals).map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const removeAt = (i) => update((d) => ({ ...d, deals: list(d.deals).filter((_, j) => j !== i) }));
  const add = (deal) => update((d) => ({ ...d, deals: [...list(d.deals), { id: `d${Date.now()}`, ...deal }] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_deal") return false;
    const p = s.action.payload || {};
    const name = coachText(p.name);
    if (!name || !isStage(p.stage)) return false;
    const value = coachNumber(p.value, 0);
    const winProb = coachNumber(p.winProb, 20);
    if (value === null || winProb === null) return false;
    add({ name, stage: p.stage, value, winProb: clamp(winProb, 0, 100) });
    return true;
  }

  const renderDeal = (deal) => (
    <Deal
      key={deal.index}
      deal={deal}
      onChange={(patch) => setAt(deal.index, patch)}
      onMove={(stage) => {
        keepFocus(`deal-stage-${deal.index}`);
        setAt(deal.index, { stage });
      }}
      onRemove={() => removeAt(deal.index)}
    />
  );

  return (
    <FrameworkFrame tool="sales_pipeline" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Weighted forecast"
          value={money(a.weightedForecast)}
          sub={a.total ? `Open pipeline ${money(a.totalPipeline)}. Closed ${money(a.closedWon)}.` : "Add your first deal below."}
        >
          {a.total > 0 && <p className="text-xs text-line-2">Each deal's value times its chance to close, added up.</p>}
        </AnswerCard>

        <AddDeal onAdd={add} />

        <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 min-[87.5rem]:grid-cols-5">
          {a.byStage.map((s) => (
            <section key={s.id} aria-label={s.label} className={`${card} bg-bg-soft p-2.5`}>
              <div className="mb-2 px-0.5">
                <h2 className="text-[15px] font-bold text-ink">{s.label}</h2>
                <p className="text-xs text-ink-2">
                  {s.deals.length} {s.deals.length === 1 ? "deal" : "deals"}, <span className="mono">{money(s.value)}</span>
                </p>
              </div>
              {s.deals.length > 0 ? <ul className="flex flex-col gap-2">{s.deals.map(renderDeal)}</ul> : <p className="px-0.5 text-[13px] text-ink-3">Nothing here yet.</p>}
            </section>
          ))}
        </div>

        {a.other.length > 0 && (
          <section aria-label="Other stage" className={`${card} bg-bg-soft p-3`}>
            <h2 className="text-[15px] font-bold text-ink">Other stage</h2>
            <p className="mb-2 text-[13px] text-ink-3">These have a stage that isn't one of the five. Choose one to move them.</p>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 min-[87.5rem]:grid-cols-5">{a.other.map(renderDeal)}</ul>
          </section>
        )}
      </div>
    </FrameworkFrame>
  );
}
