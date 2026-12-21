import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { NumberField, PlotGrid } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { ORDER, QUADRANTS, group, quadrantFor, sampleStakeholders } from "./stakeholderMapping/model";

const COACH_ACTIONS = [{ type: "add_stakeholder", label: "Add to the map", payload: '{"name": "who", "role": "their role", "power": 0-100, "interest": 0-100}' }];
const DOT = { manage: "bg-accent", satisfy: "bg-ink", inform: "bg-glow-1", monitor: "bg-line-2" };
const inline = "w-full min-w-0 truncate rounded-md border border-transparent bg-transparent px-1 py-0.5 hover:border-line-2 focus:border-accent focus:bg-bg focus:outline-none";
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const defaults = (stored) => ({ ...stored, stakeholders: Array.isArray(stored.stakeholders) ? stored.stakeholders : sampleStakeholders() });

export default function StakeholderMapping() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [draft, setDraft] = useState({ name: "", role: "" });

  if (loading || notFound || !data) return <FramePlaceholder tool="stakeholder_mapping" loading={loading} error={error} onRetry={reload} />;

  const list = data.stakeholders;
  const g = group(list);
  const setList = (next) => update((d) => ({ ...d, stakeholders: next }));
  const setAt = (i, patch) =>
    update((d) => ({ ...d, stakeholders: (Array.isArray(d.stakeholders) ? d.stakeholders : list).map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const addOne = (name, role, power = 50, interest = 50) => setList([...list, { id: `s${Date.now()}`, name, role, power, interest }]);

  function add(e) {
    e.preventDefault();
    if (!draft.name.trim()) return;
    addOne(draft.name.trim(), draft.role.trim());
    setDraft({ name: "", role: "" });
  }

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type !== "add_stakeholder") return false;
    const name = coachText(p.name);
    const power = coachNumber(p.power, 50);
    const interest = coachNumber(p.interest, 50);
    if (!name || power === null || interest === null) return false;
    const limit = (v) => Math.max(0, Math.min(100, v));
    addOne(name, coachText(p.role), limit(power), limit(interest));
    return true;
  }

  return (
    <FrameworkFrame tool="stakeholder_mapping" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="grid gap-4 p-4 md:p-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section aria-labelledby="sm-map" className={`${card} p-4`}>
          <h2 id="sm-map" className="mb-1 text-[15px] font-semibold text-ink">Power and interest</h2>
          <p className="mb-3 text-[13px] text-ink-3">Drag a person, or select one and use the arrow keys.</p>
          <PlotGrid
            label="Stakeholder map"
            items={list.map((s) => ({ ...s, x: Number(s.interest) || 0, y: Number(s.power) || 0 }))}
            itemLabel={(s) => s.name || "Unnamed"}
            itemClass={(s) => DOT[quadrantFor(s.power, s.interest)]}
            onMove={(i, { x, y }) => setAt(i, { interest: x, power: y })}
            xLabel="Interest"
            yLabel="Power"
            cellLabels={[QUADRANTS.satisfy.label, QUADRANTS.manage.label, QUADRANTS.monitor.label, QUADRANTS.inform.label]}
          />
        </section>

        <div className="flex min-w-0 flex-col gap-3">
          {ORDER.map((q) => (
            <section key={q} aria-label={QUADRANTS[q].label} className={`${card} p-4`}>
              <div className="flex items-baseline gap-2">
                <span aria-hidden="true" className={`h-2.5 w-2.5 flex-none rounded-full ${DOT[q]}`} />
                <h2 className="text-[15px] font-semibold text-ink">{QUADRANTS[q].label}</h2>
                <span className="mono text-[13px] text-ink-3">{g[q].length}</span>
              </div>
              <p className="mt-0.5 text-[13px] text-ink-3">{QUADRANTS[q].desc} {QUADRANTS[q].tactics.join(". ")}.</p>
              {g[q].length > 0 && (
                <ul className="mt-2 flex flex-col gap-2">
                  {g[q].map((s) => (
                    <li key={s.index} className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line px-2.5 py-2">
                      <div className="flex min-w-0 flex-[1_1_160px] flex-col">
                        <input aria-label={`Name, stakeholder ${s.index + 1}`} value={s.name ?? ""} placeholder="Name" onChange={(e) => setAt(s.index, { name: e.target.value })} className={inline + " font-semibold text-ink"} />
                        <input aria-label={`Role, stakeholder ${s.index + 1}`} value={s.role ?? ""} placeholder="Role" onChange={(e) => setAt(s.index, { role: e.target.value })} className={inline + " text-xs text-ink-3"} />
                      </div>
                      <NumberField label={`Power, ${s.name}`} prefix="P" value={s.power} min={0} max={100} commitOnBlur onChange={(v) => setAt(s.index, { power: v })} className="w-[84px]" />
                      <NumberField label={`Interest, ${s.name}`} prefix="I" value={s.interest} min={0} max={100} commitOnBlur onChange={(v) => setAt(s.index, { interest: v })} className="w-[84px]" />
                      <button type="button" aria-label={`Remove ${s.name || "stakeholder"}`} onClick={() => setList(list.filter((_, j) => j !== s.index))} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                        <Icon name="close" className="text-[17px]" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <form aria-label="Add a stakeholder" onSubmit={add} className={`${card} flex flex-wrap gap-2 p-4`}>
            <input aria-label="Stakeholder name" placeholder="Name or team, e.g. finance director" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} className={`${field} flex-[2_1_180px]`} />
            <input aria-label="Stakeholder role" placeholder="Role (optional)" value={draft.role} onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))} className={`${field} flex-[1_1_120px]`} />
            <button type="submit" className={btnPrimary}>Add</button>
          </form>
        </div>
      </div>
    </FrameworkFrame>
  );
}
