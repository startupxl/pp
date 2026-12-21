import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { card, btn, btnSm } from "../components/ui";
import { AnswerCard, EmptyHint, ItemList, LineField, NumberField } from "../components/blocks";
import { pct } from "../lib/format";
import { num } from "../lib/num";
import { analyzeFunnel, withDefaults } from "./funnel/model";

const COACH_ACTIONS = [
  { type: "add_source", label: "Add this source", payload: '{"name": "where candidates came from", "count": 0}' },
];

const SOURCE_FIELDS = [
  { key: "name", label: "Source", type: "text", placeholder: "e.g. Referrals" },
  { key: "count", label: "Candidates", type: "number", width: "w-32 flex-none" },
];

const list = (v) => (Array.isArray(v) ? v : []);
const stageName = (s, i) => String(s?.label ?? "").trim() || `Stage ${i + 1}`;
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function AddStage({ onAdd }) {
  const [d, setD] = useState({ label: "", count: "" });
  return (
    <form
      aria-label="Add a stage"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.label.trim()) return;
        onAdd({ label: d.label.trim(), count: num(d.count) });
        setD({ label: "", count: "" });
      }}
      className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_140px_auto]"
    >
      <input aria-label="New stage" placeholder="e.g. Take-home task" value={d.label} onChange={(e) => setD((v) => ({ ...v, label: e.target.value }))} className={field} />
      <NumberField label="New stage, count" placeholder="How many" value={d.count} keepString onChange={(count) => setD((v) => ({ ...v, count }))} />
      <button type="submit" className={`${btn} ${btnSm} justify-center`}>
        <Icon name="add" className="text-[16px]" /> Add stage
      </button>
    </form>
  );
}

export default function RecruitmentFunnel() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="recruitment_funnel" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeFunnel(data);
  const stages = list(data.stages);
  const maxCount = Math.max(1, ...stages.map((s) => num(s?.count)));

  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setStage = (i, patch) => update((d) => ({ ...d, stages: list(d.stages).map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const removeStage = (i) => update((d) => ({ ...d, stages: list(d.stages).filter((_, j) => j !== i) }));
  const addStage = (s) => update((d) => ({ ...d, stages: [...list(d.stages), { id: `st${Date.now()}`, ...s }] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_source") return false;
    const p = s.action.payload || {};
    const name = coachText(p.name);
    const count = coachNumber(p.count, 0);
    if (!name || count === null) return false;
    update((d) => ({ ...d, sources: [...list(d.sources), { id: `s${Date.now()}`, name, count }] }));
    return true;
  }

  const b = a.bottleneck;
  const bIndex = b ? a.withConversion.indexOf(b) : -1;
  const sub =
    b && b.conversion !== null
      ? `Biggest drop: ${stageName(stages[bIndex - 1], bIndex - 1)} to ${stageName(b, bIndex)} (${pct(b.conversion, 1)} move on).`
      : "Add at least two stages with counts to find the biggest drop.";
  const top = a.topSource;

  return (
    <FrameworkFrame
      tool="recruitment_funnel"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <AnswerCard label="Applicant to hire" value={pct(a.overallConversion, 1)} sub={sub} />
          <section aria-labelledby="rf-days" className={`${card} p-4`}>
            <p id="rf-days" className="text-[13px] text-ink-3">Time to hire</p>
            <NumberField label="Days to hire" suffix="days" min="0" value={data.timeToHireDays} onChange={(timeToHireDays) => set({ timeToHireDays })} className="mt-1 w-36" />
            <p className="mt-1 text-xs text-ink-3">from application to accepted offer</p>
          </section>
        </div>

        <section className={`${card} p-4`} aria-labelledby="rf-funnel">
          <h2 id="rf-funnel" className="mb-3 text-[15px] font-bold text-ink">Funnel</h2>
          {stages.length === 0 ? (
            <EmptyHint example="Applied 1,240, Screened 148, Hired 12">Add your first stage below.</EmptyHint>
          ) : (
            <ol aria-label="Stages" className="flex flex-col gap-2">
              {stages.map((s, i) => {
                const name = stageName(s, i);
                const conv = a.withConversion[i].conversion;
                const width = Math.max(6, (num(s?.count) / maxCount) * 100);
                const isDrop = i === bIndex;
                return (
                  <li key={i} className="grid grid-cols-[minmax(0,1fr)_104px_32px] items-center gap-x-2 gap-y-1.5 rounded-[12px] border border-line p-2.5 md:grid-cols-[180px_minmax(0,1fr)_120px_150px_32px] md:gap-x-3 md:border-0 md:p-0">
                    <LineField label={`Stage ${i + 1}`} value={String(s?.label ?? "")} onChange={(label) => setStage(i, { label })} className="col-start-1 row-start-1 w-full" />
                    <div className="col-span-3 row-start-2 flex h-6 justify-center md:col-span-1 md:col-start-2 md:row-start-1 md:h-8" aria-hidden="true">
                      <div className={`h-full rounded-[8px] ${isDrop ? "bg-warn" : "bg-accent"}`} style={{ width: `${width}%`, opacity: 1 - (i / Math.max(stages.length, 1)) * 0.45 }} />
                    </div>
                    <NumberField label={`Count, ${name}`} min="0" value={s?.count} onChange={(count) => setStage(i, { count })} className="col-start-2 row-start-1 md:col-start-3" />
                    <span className={`col-span-3 row-start-3 text-center text-[13px] md:col-span-1 md:col-start-4 md:row-start-1 md:text-left ${isDrop ? "font-semibold text-ink" : "text-ink-3"}`}>
                      {i === 0 ? "Top of funnel" : conv === null ? "—" : `${pct(conv, 1)} from ${stageName(stages[i - 1], i - 1)}`}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove stage ${i + 1}`}
                      onClick={() => removeStage(i)}
                      className="col-start-3 row-start-1 grid h-8 w-8 place-items-center justify-self-end rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag md:col-start-5"
                    >
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          <AddStage onAdd={addStage} />
        </section>

        <section className={`${card} p-4`} aria-labelledby="rf-sources">
          <h2 id="rf-sources" className="text-[15px] font-bold text-ink">Where candidates come from</h2>
          <p className="mb-2 text-[13px] text-ink-3">
            {top && num(top.count) > 0 ? `${String(top.name ?? "").trim() || "One source"} brings the most candidates (${pct(top.pct, 1)}).` : "Add where your candidates come from."}
          </p>
          {a.withPct.length > 0 && (
            <ul aria-label="Source shares" className="mb-3 flex flex-wrap gap-2">
              {a.withPct.map((s, i) => (
                <li key={i} className="rounded-full bg-bg-soft px-2.5 py-1 text-[12px] text-ink-2">
                  {String(s.name ?? "").trim() || `Source ${i + 1}`} <span className="mono font-semibold text-ink">{pct(s.pct, 0)}</span>
                </li>
              ))}
            </ul>
          )}
          <ItemList label="Sources" itemLabel="source" items={list(data.sources)} onChange={(items) => set({ sources: items })} fields={SOURCE_FIELDS} nameKey="name" idPrefix="s" addLabel="Add source" empty="No sources yet." />
        </section>
      </div>
    </FrameworkFrame>
  );
}
