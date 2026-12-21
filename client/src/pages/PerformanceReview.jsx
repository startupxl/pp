import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint, ProgressField, RatingField } from "../components/blocks";
import { btnGhost, btnSm, card } from "../components/ui";
import { analyzeReview, defaultData } from "./performanceReview/model";

const COACH_ACTIONS = [{ type: "add_development_goal", label: "Add as a development goal", payload: '{"title": "the goal"}' }];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const area = `${field} w-full resize-y leading-relaxed`;
const arr = (v) => (Array.isArray(v) ? v : []);
const removeBtn = "grid h-7 w-7 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag";
const defaults = (stored) => ({ ...defaultData(), ...stored });
const has = (v) => String(v ?? "").trim().length > 0;
const ABOUT = [
  ["employeeName", "Name", "Who is being reviewed"],
  ["role", "Role", "Their role"],
  ["reviewCycle", "Review cycle", "e.g. 2026 year end"],
  ["manager", "Manager", "Who wrote this review"],
];
const SUMMARY = [
  ["strengths", "Strengths", "What they do that others rely on"],
  ["improvements", "To improve", "One or two specific things, with an example"],
  ["managerNotes", "Manager notes", "Anything else: readiness for a bigger role, support they need"],
];

function AddForm({ label, placeholder, onAdd }) {
  const [text, setText] = useState("");
  return (
    <form
      aria-label={label}
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onAdd(text.trim());
        setText("");
      }}
      className="mt-2 flex gap-2"
    >
      <input aria-label={label} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} className={`${field} w-0 flex-1`} />
      <button type="submit" className={`${btnGhost} ${btnSm}`}>Add</button>
    </form>
  );
}

export default function PerformanceReview() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="performance_review" loading={loading} error={error} onRetry={reload} />;

  const comps = arr(data.competencies);
  const okrs = arr(data.okrs);
  const goals = arr(data.developmentGoals);
  const a = analyzeReview(data);
  const set = (key, value) => update((d) => ({ ...d, [key]: value }));
  const setIn = (key, i, patch) => update((d) => ({ ...d, [key]: arr(d[key]).map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const removeIn = (key, i) => update((d) => ({ ...d, [key]: arr(d[key]).filter((_, j) => j !== i) }));
  const addGoal = (t) => update((d) => ({ ...d, developmentGoals: [...arr(d.developmentGoals), { id: `g${Date.now()}`, title: t, done: false }] }));
  const steps = [
    { key: "about", label: "About", done: ABOUT.some(([k]) => has(data[k])) },
    { key: "ratings", label: "Ratings", done: comps.length > 0 },
    { key: "goals", label: "Goals", done: okrs.length + goals.length > 0 },
    { key: "summary", label: "Summary", done: SUMMARY.some(([k]) => has(data[k])) },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || "about";

  function applySuggestion(s) {
    const t = String(s.action?.payload?.title || "").trim();
    if (s.action?.type !== "add_development_goal" || !t) return false;
    addGoal(t);
    return true;
  }

  return (
    <FrameworkFrame
      tool="performance_review"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`pr-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Overall" value={a.hasContent ? a.tier : "—"} valueClassName="text-2xl md:text-[28px]" sub={a.summary}>
          {a.hasContent && (
            <p className="mono mt-2 text-sm text-line-2">
              {a.avgRating} / 5{a.goalsTotal > 0 ? `, ${a.goalsDone} of ${a.goalsTotal} development goals done` : ""}
            </p>
          )}
        </AnswerCard>

        <section id="pr-about" aria-labelledby="pr-h-about" className={`${card} scroll-mt-4 p-4`}>
          <h2 id="pr-h-about" className="mb-3 text-[15px] font-semibold text-ink">About</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {ABOUT.map(([k, label, ph]) => (
              <label key={k} className="flex flex-col gap-1 text-[13px] text-ink-2">
                {label}
                <input value={data[k] ?? ""} placeholder={ph} onChange={(e) => set(k, e.target.value)} className={field} />
              </label>
            ))}
          </div>
        </section>

        <section id="pr-ratings" aria-labelledby="pr-h-ratings" className={`${card} scroll-mt-4 p-4`}>
          <h2 id="pr-h-ratings" className="mb-3 text-[15px] font-semibold text-ink">Ratings</h2>
          <ul className="flex flex-col gap-3">
            {comps.map((c, i) => {
              const name = c.name || `competency ${i + 1}`;
              return (
                <li key={c.id ?? i} className="flex flex-col gap-2 rounded-[10px] border border-line p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{c.name}</span>
                    <RatingField label={`Rating, ${name}`} value={Number(c.rating) || 0} onChange={(v) => setIn("competencies", i, { rating: v })} />
                  </div>
                  <textarea aria-label={`Notes, ${name}`} rows={2} value={c.notes ?? ""} placeholder="An example that shows this rating" onChange={(e) => setIn("competencies", i, { notes: e.target.value })} className={area} />
                </li>
              );
            })}
          </ul>
        </section>

        <section id="pr-goals" aria-labelledby="pr-h-goals" className="grid scroll-mt-4 gap-3 md:grid-cols-2">
          <h2 id="pr-h-goals" className="sr-only">Goals</h2>
          <section aria-labelledby="pr-okrs" className={`${card} min-w-0 p-4`}>
            <h3 id="pr-okrs" className="text-sm font-semibold text-ink">OKRs this cycle</h3>
            {okrs.length === 0 ? (
              <EmptyHint example="Cut no-shows to under 8%" className="mt-1">Add the key results they owned this cycle.</EmptyHint>
            ) : (
              <ul aria-label="OKRs" className="mt-2 flex flex-col gap-2">
                {okrs.map((o, i) => {
                  const name = o.title || `OKR ${i + 1}`;
                  return (
                    <li key={o.id ?? i} className="flex flex-col gap-1.5 rounded-[10px] border border-line px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 text-sm text-ink">{o.title}</span>
                        <button type="button" aria-label={`Remove ${name}`} onClick={() => removeIn("okrs", i)} className={removeBtn}>
                          <Icon name="close" className="text-[17px]" />
                        </button>
                      </div>
                      <ProgressField label={`Progress, ${name}`} value={o.progress ?? 0} onChange={(v) => setIn("okrs", i, { progress: v })} />
                    </li>
                  );
                })}
              </ul>
            )}
            <AddForm label="Add an OKR" placeholder="A key result they owned" onAdd={(t) => update((d) => ({ ...d, okrs: [...arr(d.okrs), { id: `o${Date.now()}`, title: t, progress: 0 }] }))} />
          </section>
          <section aria-labelledby="pr-dev" className={`${card} min-w-0 p-4`}>
            <h3 id="pr-dev" className="text-sm font-semibold text-ink">Development goals</h3>
            {goals.length === 0 ? (
              <EmptyHint example="Lead the 2027 budget plan" className="mt-1">Add what they'll work on next cycle.</EmptyHint>
            ) : (
              <ul aria-label="Development goals" className="mt-2 flex flex-col gap-1.5">
                {goals.map((g, i) => {
                  const name = g.title || `goal ${i + 1}`;
                  return (
                    <li key={g.id ?? i} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-1.5 text-sm">
                      <input type="checkbox" aria-label={`Done, ${name}`} checked={!!g.done} onChange={(e) => setIn("developmentGoals", i, { done: e.target.checked })} className="accent-[var(--color-accent)]" />
                      <span className={`min-w-0 flex-1 ${g.done ? "text-ink-3 line-through" : "text-ink"}`}>{g.title}</span>
                      <button type="button" aria-label={`Remove ${name}`} onClick={() => removeIn("developmentGoals", i)} className={removeBtn}>
                        <Icon name="close" className="text-[17px]" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <AddForm label="Add a development goal" placeholder="Something to grow into" onAdd={addGoal} />
          </section>
        </section>

        <section id="pr-summary" aria-labelledby="pr-h-summary" className={`${card} scroll-mt-4 p-4`}>
          <h2 id="pr-h-summary" className="mb-3 text-[15px] font-semibold text-ink">Summary</h2>
          <div className="flex flex-col gap-3">
            {SUMMARY.map(([k, label, ph]) => (
              <label key={k} className="flex flex-col gap-1 text-[13px] text-ink-2">
                {label}
                <textarea rows={3} value={data[k] ?? ""} placeholder={ph} onChange={(e) => set(k, e.target.value)} className={area} />
              </label>
            ))}
          </div>
        </section>
      </div>
    </FrameworkFrame>
  );
}
