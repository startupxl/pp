import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { useFocusLater } from "../hooks/useFocusLater";
import { AnswerCard, ProgressField } from "../components/blocks";
import { btnSm, btnGhost, card } from "../components/ui";
import { DEFAULT_QUARTERS, analyzeRoadmap, moveMilestone } from "./productRoadmap/model";

const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const inline = "w-full min-w-0 rounded-md border border-transparent bg-transparent px-1 py-0.5 hover:border-line-2 focus:border-accent focus:bg-bg focus:outline-none";
const defaults = (stored) => ({ ...stored, quarters: Array.isArray(stored.quarters) && stored.quarters.length ? stored.quarters : DEFAULT_QUARTERS() });
const ms = (q) => (Array.isArray(q?.milestones) ? q.milestones : []);
const emptyDraft = { category: "", title: "", description: "" };

function Milestone({ m, prev, next, onChange, onMove, onRemove }) {
  const name = m.title || "Untitled milestone";
  return (
    <li className="flex flex-col gap-2 rounded-[10px] border border-line bg-bg p-3">
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <input aria-label={`Category, ${name}`} value={m.category ?? ""} placeholder="Category" onChange={(e) => onChange({ category: e.target.value })} className={`${inline} w-auto max-w-full rounded-full bg-accent-tint px-2 text-xs font-semibold text-accent`} />
          <input aria-label={`Milestone, ${name}`} value={m.title ?? ""} placeholder="What customers get" onChange={(e) => onChange({ title: e.target.value })} className={`${inline} mt-1 text-sm font-semibold text-ink`} />
        </div>
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className="grid h-7 w-7 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
          <Icon name="close" className="text-[17px]" />
        </button>
      </div>
      <textarea aria-label={`Description, ${name}`} rows={2} value={m.description ?? ""} placeholder="One line on why it matters" onChange={(e) => onChange({ description: e.target.value })} className={`${inline} resize-none text-[13px] text-ink-2`} />
      <ProgressField label={`Progress, ${name}`} value={m.progress ?? 0} onChange={(v) => onChange({ progress: v })} />
      {(prev || next) && (
        <div className="flex flex-wrap gap-1">
          {prev && (
            <button type="button" aria-label={`Move ${name} to ${prev}`} onClick={() => onMove(-1)} className={`${btnGhost} ${btnSm}`}>
              <Icon name="arrow_back" className="text-[16px]" /> Earlier
            </button>
          )}
          {next && (
            <button type="button" aria-label={`Move ${name} to ${next}`} onClick={() => onMove(1)} className={`${btnGhost} ${btnSm}`}>
              Later <Icon name="arrow_forward" className="text-[16px]" />
            </button>
          )}
        </div>
      )}
    </li>
  );
}

export default function ProductRoadmap() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const focusLater = useFocusLater();
  const [drafts, setDrafts] = useState({});

  if (loading || notFound || !data) return <FramePlaceholder tool="product_roadmap" loading={loading} error={error} onRetry={reload} />;

  const quarters = data.quarters;
  const a = analyzeRoadmap(quarters);
  const coachActions = [
    {
      type: "add_milestone",
      label: "Add to the roadmap",
      payload: `{"quarter": one of ${JSON.stringify(quarters.map((q) => q.id).filter(Boolean))}, "title": "what customers get", "category": "short label", "description": "one line"}`,
    },
  ];
  const qs = (d) => (Array.isArray(d.quarters) && d.quarters.length ? d.quarters : quarters);
  const setQuarters = (fn) => update((d) => ({ ...d, quarters: fn(qs(d)) }));
  const setQuarter = (qi, patch) => setQuarters((list) => list.map((q, i) => (i === qi ? { ...q, ...patch } : q)));
  const setMs = (qi, fn) => setQuarters((list) => list.map((q, i) => (i === qi ? { ...q, milestones: fn(ms(q)) } : q)));
  const addTo = (qi, m) => setMs(qi, (list) => [...list, { id: `m${Date.now()}`, category: m.category || "Feature", title: m.title, description: m.description || "", progress: 0 }]);

  function add(e, qi) {
    e.preventDefault();
    const d = drafts[qi] || emptyDraft;
    if (!d.title.trim()) return;
    addTo(qi, { category: d.category.trim(), title: d.title.trim(), description: d.description.trim() });
    setDrafts((v) => ({ ...v, [qi]: emptyDraft }));
  }

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    const qi = quarters.findIndex((q) => q.id === p.quarter);
    if (s.action?.type !== "add_milestone" || qi < 0 || !String(p.title || "").trim()) return false;
    addTo(qi, { category: String(p.category || "").trim(), title: String(p.title).trim(), description: String(p.description || "").trim() });
    return true;
  }

  return (
    <FrameworkFrame tool="product_roadmap" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={coachActions} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Average progress" value={a.total ? `${a.avgProgress}%` : "—"} sub={a.insight} />

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {quarters.map((q, qi) => {
            const d = drafts[qi] || emptyDraft;
            const stat = a.perQuarter?.[qi];
            const label = q.label || `Quarter ${qi + 1}`;
            return (
              <section key={q.id ?? qi} aria-label={label} className={`${card} flex min-w-0 flex-col gap-3 p-3`}>
                <div>
                  <input aria-label={`Quarter name, ${label}`} value={q.label ?? ""} placeholder={`Quarter ${qi + 1}`} onChange={(e) => setQuarter(qi, { label: e.target.value })} className={`${inline} text-[15px] font-semibold text-ink`} />
                  <p className="mono px-1 text-xs text-ink-3">
                    {ms(q).length} {ms(q).length === 1 ? "milestone" : "milestones"}
                    {stat?.avg !== null && stat?.avg !== undefined ? `, ${stat.avg}% done` : ""}
                  </p>
                </div>
                {ms(q).length > 0 && (
                  <ul aria-label={`Milestones, ${label}`} className="flex flex-col gap-2">
                    {ms(q).map((m, mi) => (
                      <Milestone
                        key={m.id ?? mi}
                        m={m}
                        prev={qi > 0 ? quarters[qi - 1].label || `Quarter ${qi}` : null}
                        next={qi < quarters.length - 1 ? quarters[qi + 1].label || `Quarter ${qi + 2}` : null}
                        onChange={(patch) => setMs(qi, (list) => list.map((x, j) => (j === mi ? { ...x, ...patch } : x)))}
                        onMove={(dir) => (focusLater((l) => l.startsWith(`Move ${m.title || "Untitled milestone"} to `)), setQuarters((list) => moveMilestone(list, qi, mi, dir)))}
                        onRemove={() => setMs(qi, (list) => list.filter((_, j) => j !== mi))}
                      />
                    ))}
                  </ul>
                )}
                <form aria-label={`Add a milestone to ${label}`} onSubmit={(e) => add(e, qi)} className="mt-auto flex flex-col gap-2 border-t border-line pt-3">
                  <input aria-label={`New milestone, ${label}`} placeholder="What customers get, e.g. online booking" value={d.title} onChange={(e) => setDrafts((v) => ({ ...v, [qi]: { ...d, title: e.target.value } }))} className={field} />
                  <div className="flex gap-2">
                    <input aria-label={`New milestone category, ${label}`} placeholder="Category" value={d.category} onChange={(e) => setDrafts((v) => ({ ...v, [qi]: { ...d, category: e.target.value } }))} className={`${field} w-0 flex-1`} />
                    <button type="submit" className={`${btnGhost} ${btnSm}`}>
                      <Icon name="add" className="text-[16px]" /> Add
                    </button>
                  </div>
                </form>
              </section>
            );
          })}
        </div>
      </div>
    </FrameworkFrame>
  );
}
