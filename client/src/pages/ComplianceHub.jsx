import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card, btn, btnSm } from "../components/ui";
import { AnswerCard, Bar, CheckItems, EmptyHint, ItemList, LineField } from "../components/blocks";
import { analyzeCompliance, withDefaults, URGENCIES, DOC_STATUSES } from "./compliance/model";

const COACH_ACTIONS = [
  { type: "add_control", label: "Add to this checklist", payload: '{"framework": "framework name", "label": "the control to add"}' },
];

const list = (v) => (Array.isArray(v) ? v : []);
const nameOf = (v, fallback) => String(v ?? "").trim() || fallback;
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function RemoveButton({ label, onClick }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid h-8 w-8 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
      <Icon name="close" className="text-[17px]" />
    </button>
  );
}

function AddFramework({ onAdd }) {
  const [d, setD] = useState({ name: "", subtitle: "" });
  return (
    <form
      aria-label="Add a framework"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.name.trim()) return;
        onAdd({ name: d.name.trim(), subtitle: d.subtitle.trim() });
        setD({ name: "", subtitle: "" });
      }}
      className={`${card} grid gap-2 border-dashed p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]`}
    >
      <input aria-label="New framework" placeholder="e.g. ISO 27001" value={d.name} onChange={(e) => setD((v) => ({ ...v, name: e.target.value }))} className={field} />
      <input aria-label="New framework, description" placeholder="What it covers" value={d.subtitle} onChange={(e) => setD((v) => ({ ...v, subtitle: e.target.value }))} className={field} />
      <button type="submit" className={`${btn} ${btnSm} justify-center`}>
        <Icon name="add" className="text-[16px]" /> Add framework
      </button>
    </form>
  );
}

function UrgencySelect({ label, value, onChange }) {
  const stored = String(value ?? "");
  const known = URGENCIES.some((u) => u.value === stored);
  return (
    <select aria-label={label} value={stored} onChange={(e) => onChange(e.target.value)} className={`${field} w-36 flex-none`}>
      {!stored && <option value="">Choose</option>}
      {URGENCIES.map((u) => (
        <option key={u.value} value={u.value}>{u.label}</option>
      ))}
      {stored && !known && <option value={stored}>{stored}</option>}
    </select>
  );
}

export default function ComplianceHub() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="compliance_hub" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeCompliance(data);
  const frameworks = list(data.frameworks);
  const deadlines = list(data.deadlines);
  const documents = list(data.documents);
  const statusOptions = [...new Set([...DOC_STATUSES, ...documents.map((d) => String(d?.status ?? "")).filter(Boolean)])].map((s) => ({ value: s, label: s }));
  const docFields = [
    { key: "name", label: "Document", type: "text", placeholder: "e.g. Information security policy" },
    { key: "owner", label: "Owner", type: "text", placeholder: "Who keeps it", width: "w-40 flex-none" },
    { key: "status", label: "Status", type: "select", options: statusOptions, width: "w-32 flex-none" },
  ];

  const setAt = (key, i, patch) => update((d) => ({ ...d, [key]: list(d[key]).map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const removeAt = (key, i) => update((d) => ({ ...d, [key]: list(d[key]).filter((_, j) => j !== i) }));
  const append = (key, item) => update((d) => ({ ...d, [key]: [...list(d[key]), item] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_control") return false;
    const p = s.action.payload || {};
    const label = String(p.label ?? "").trim();
    const want = String(p.framework ?? "").trim().toLowerCase();
    const index = frameworks.findIndex((f) => String(f?.name ?? "").trim().toLowerCase() === want);
    if (!label || !want || index < 0) return false;
    update((d) => ({
      ...d,
      frameworks: list(d.frameworks).map((f, j) => (j === index ? { ...f, items: [...list(f?.items), { id: `c${Date.now()}`, label, done: false }] } : f)),
    }));
    return true;
  }

  const overdue = a.overdueCount;

  return (
    <FrameworkFrame
      tool="compliance_hub"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Audit readiness"
          value={`${a.readinessScore}%`}
          sub={`${a.totalDone} of ${a.totalItems} controls done. ${overdue} deadline${overdue === 1 ? "" : "s"} overdue.`}
        >
          <Bar value={a.readinessScore} tone="glow" className="mt-2 max-w-md" />
        </AnswerCard>

        <div className="grid items-start gap-4 lg:grid-cols-2">
          {frameworks.map((f, i) => {
            const name = nameOf(f?.name, `Framework ${i + 1}`);
            const p = a.withProgress[i];
            return (
              <section key={i} aria-label={name} className={`${card} flex min-w-0 flex-col gap-2 p-4`}>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <LineField label={`Framework ${i + 1}`} value={String(f?.name ?? "")} onChange={(v) => setAt("frameworks", i, { name: v })} className="w-full border-transparent px-1.5 text-[15px] font-bold hover:border-line" />
                    <LineField label={`Framework ${i + 1} description`} value={String(f?.subtitle ?? "")} placeholder="What it covers" onChange={(v) => setAt("frameworks", i, { subtitle: v })} className="w-full border-transparent px-1.5 text-[13px] text-ink-3 hover:border-line" />
                  </div>
                  <RemoveButton label={`Remove framework ${i + 1}`} onClick={() => removeAt("frameworks", i)} />
                </div>
                <div className="flex items-center gap-3 px-1.5">
                  <Bar value={p.pct} tone={p.pct === 100 ? "success" : "accent"} className="flex-1" />
                  <span className="mono text-[13px] text-ink-2">{p.done} of {p.total}</span>
                </div>
                <CheckItems label={`Controls, ${name}`} items={list(f?.items)} onChange={(items) => setAt("frameworks", i, { items })} idPrefix="c" placeholder="e.g. Quarterly access review" />
              </section>
            );
          })}
          <AddFramework onAdd={(fw) => append("frameworks", { id: `f${Date.now()}`, ...fw, items: [] })} />
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-2">
          <section className={`${card} min-w-0 p-4`} aria-labelledby="co-deadlines">
            <h2 id="co-deadlines" className="mb-2 text-[15px] font-bold text-ink">Deadlines</h2>
            {deadlines.length === 0 ? (
              <EmptyHint example="Annual privacy impact assessment, next month">No deadlines listed yet.</EmptyHint>
            ) : (
              <ul aria-label="Deadlines" className="flex flex-col gap-1.5">
                {deadlines.map((dl, i) => {
                  const label = nameOf(dl?.label, `deadline ${i + 1}`);
                  const isOverdue = dl?.urgency === "Overdue";
                  return (
                    <li key={i} className={`flex flex-wrap items-center gap-2 rounded-[10px] p-1.5 ${isOverdue ? "bg-flag-tint" : ""}`}>
                      {isOverdue && <Icon name="error" className="text-[18px] text-flag" />}
                      <LineField label={`Deadline ${i + 1}`} value={String(dl?.label ?? "")} onChange={(v) => setAt("deadlines", i, { label: v })} className="w-0 min-w-[10rem] flex-1" />
                      <UrgencySelect label={`Urgency, ${label}`} value={dl?.urgency} onChange={(urgency) => setAt("deadlines", i, { urgency })} />
                      <RemoveButton label={`Remove deadline ${i + 1}`} onClick={() => removeAt("deadlines", i)} />
                    </li>
                  );
                })}
              </ul>
            )}
            <button
              type="button"
              onClick={() => append("deadlines", { id: `dl${Date.now()}`, label: "", urgency: "Later" })}
              className="mt-2 inline-flex items-center gap-1.5 rounded-[10px] px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-tint"
            >
              <Icon name="add" className="text-[18px]" /> Add deadline
            </button>
          </section>

          <section className={`${card} min-w-0 p-4`} aria-labelledby="co-docs">
            <h2 id="co-docs" className="text-[15px] font-bold text-ink">Documents</h2>
            <p className="mb-2 text-[13px] text-ink-3">Names only. Files aren't stored here.</p>
            <ItemList label="Documents" itemLabel="document" items={documents} onChange={(items) => update((d) => ({ ...d, documents: items }))} fields={docFields} nameKey="name" idPrefix="d" addLabel="Add document" empty="No documents listed yet." />
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
