import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card, btn, btnSm } from "../components/ui";
import { AnswerCard, Bar, CheckItems, EmptyHint, ItemList, LineField } from "../components/blocks";
import { analyzeOnboarding, withDefaults } from "./onboarding/model";

const COACH_ACTIONS = [
  { type: "add_task", label: "Add to this phase", payload: '{"phase": "phase name", "label": "the task"}' },
];

const CONTACT_FIELDS = [
  { key: "name", label: "Name", type: "text", placeholder: "e.g. Jordan Smith" },
  { key: "role", label: "Role", type: "text", placeholder: "e.g. Manager" },
];

const list = (v) => (Array.isArray(v) ? v : []);
const phaseName = (p, i) => String(p?.label ?? "").trim() || `Phase ${i + 1}`;
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function AddPhase({ onAdd }) {
  const [label, setLabel] = useState("");
  return (
    <form
      aria-label="Add a phase"
      onSubmit={(e) => {
        e.preventDefault();
        if (!label.trim()) return;
        onAdd(label.trim());
        setLabel("");
      }}
      className="flex gap-2"
    >
      <input aria-label="New phase" placeholder="e.g. Month 2: Owning a project" value={label} onChange={(e) => setLabel(e.target.value)} className={`${field} flex-1`} />
      <button type="submit" className={`${btn} ${btnSm} shrink-0`}>
        <Icon name="add" className="text-[16px]" /> Add phase
      </button>
    </form>
  );
}

export default function OnboardingRoadmap() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="onboarding_roadmap" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeOnboarding(data);
  const phases = list(data.phases);
  const steps = a.phaseProgress.map((p, i) => ({ key: `p${i}`, label: phaseName(p, i), done: p.total > 0 && p.done === p.total }));
  const current = picked && steps.some((s) => s.key === picked) ? picked : steps.find((s) => !s.done)?.key || steps[0]?.key;

  const setPhase = (i, patch) => update((d) => ({ ...d, phases: list(d.phases).map((p, j) => (j === i ? { ...p, ...patch } : p)) }));
  const removePhase = (i) => update((d) => ({ ...d, phases: list(d.phases).filter((_, j) => j !== i) }));
  const addPhase = (label) => update((d) => ({ ...d, phases: [...list(d.phases), { id: `p${Date.now()}`, label, tasks: [] }] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_task") return false;
    const p = s.action.payload || {};
    const label = String(p.label ?? "").trim();
    const want = String(p.phase ?? "").trim().toLowerCase();
    const index = phases.findIndex((ph) => String(ph?.label ?? "").trim().toLowerCase() === want);
    if (!label || !want || index < 0) return false;
    update((d) => ({ ...d, phases: list(d.phases).map((ph, j) => (j === index ? { ...ph, tasks: [...list(ph?.tasks), { id: `t${Date.now()}`, label, done: false }] } : ph)) }));
    return true;
  }

  const cur = a.currentPhase;
  const allDone = a.taskCount > 0 && a.doneCount === a.taskCount;
  const sub = allDone
    ? "All done."
    : cur
      ? `Now: ${phaseName(cur, a.phaseProgress.indexOf(cur))} (${cur.done} of ${cur.total} done).`
      : "Add the phases of their first weeks.";

  return (
    <FrameworkFrame
      tool="onboarding_roadmap"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(key) => {
        setPicked(key);
        document.getElementById(`ob-${key}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="grid items-start gap-4 p-4 md:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <div className="flex min-w-0 flex-col gap-4">
          <AnswerCard label="Onboarding progress" value={`${a.overallProgress}%`} sub={sub}>
            <Bar value={a.overallProgress} tone="glow" className="mt-2" />
          </AnswerCard>

          <section className={`${card} p-4`} aria-labelledby="ob-phases">
            <h2 id="ob-phases" className="mb-3 text-[15px] font-bold text-ink">Phases</h2>
            {phases.length === 0 ? (
              <EmptyHint example="Before day one: laptop shipped, accounts ready">Add the first phase below.</EmptyHint>
            ) : (
              <ol aria-label="Phases" className="relative flex flex-col gap-5 border-l-2 border-line pl-5">
                {phases.map((ph, i) => {
                  const pr = a.phaseProgress[i];
                  const name = phaseName(ph, i);
                  const done = pr.total > 0 && pr.done === pr.total;
                  return (
                    <li key={i} id={`ob-p${i}`} className="relative scroll-mt-24">
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[29px] top-2.5 grid h-4 w-4 place-items-center rounded-full border-2 ${done ? "border-success bg-success" : cur === pr ? "border-accent bg-bg" : "border-line-2 bg-bg"}`}
                      />
                      <div className="flex items-start gap-2">
                        <LineField label={`Phase ${i + 1}`} value={String(ph?.label ?? "")} onChange={(label) => setPhase(i, { label })} className="w-0 flex-1 border-transparent px-1.5 text-[15px] font-semibold hover:border-line" />
                        <button
                          type="button"
                          aria-label={`Remove phase ${i + 1}`}
                          onClick={() => removePhase(i)}
                          className="grid h-8 w-8 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag"
                        >
                          <Icon name="close" className="text-[17px]" />
                        </button>
                      </div>
                      <div className="my-2 flex items-center gap-3 px-1.5">
                        <Bar value={pr.pct} tone={done ? "success" : "accent"} className="flex-1" />
                        <span className="mono text-[13px] text-ink-2">{pr.done} of {pr.total}</span>
                      </div>
                      <CheckItems label={`Tasks, ${name}`} items={list(ph?.tasks)} onChange={(tasks) => setPhase(i, { tasks })} idPrefix="t" placeholder="e.g. Meet the team" />
                    </li>
                  );
                })}
              </ol>
            )}
            <div className="mt-4">
              <AddPhase onAdd={addPhase} />
            </div>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <section className={`${card} p-4`} aria-labelledby="ob-hire">
            <h2 id="ob-hire" className="mb-2 text-[15px] font-bold text-ink">Who's joining</h2>
            <input
              aria-label="New hire"
              value={String(data.employeeName ?? "")}
              placeholder="e.g. Leah Okafor"
              onChange={(e) => update((d) => ({ ...d, employeeName: e.target.value }))}
              className={`${field} w-full`}
            />
          </section>
          <section className={`${card} p-4`} aria-labelledby="ob-people">
            <h2 id="ob-people" className="mb-2 text-[15px] font-bold text-ink">People to know</h2>
            <ItemList label="People to know" itemLabel="person" items={list(data.contacts)} onChange={(items) => update((d) => ({ ...d, contacts: items }))} fields={CONTACT_FIELDS} nameKey="name" idPrefix="c" addLabel="Add person" empty="Who should they meet first?" />
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
