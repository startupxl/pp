import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint, ItemList } from "../components/blocks";
import { card } from "../components/ui";
import { SECTIONS, computeCompletion, sectionDone, statusLabel } from "./projectCharter/model";

const COACH_ACTIONS = [
  { type: "add_risk", label: "Add this risk", payload: '{"title": "what could happen", "description": "one sentence"}' },
  { type: "add_requirement", label: "Add this requirement", payload: '{"text": "the requirement"}' },
];
const arr = (v) => (Array.isArray(v) ? v : []);
const input = "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

const FIELDS = {
  objectives: [
    { key: "label", label: "Objective", placeholder: "What you'll change, e.g. phone bookings" },
    { key: "value", label: "Target", placeholder: "e.g. down 40%", width: "min-w-0 basis-32 flex-1" },
    { key: "description", label: "How it's measured", placeholder: "How you'll know", width: "min-w-0 basis-full" },
  ],
  milestones: [
    { key: "name", label: "Milestone", placeholder: "e.g. pilot live in one clinic" },
    { key: "date", label: "Date", placeholder: "e.g. 2 Feb", width: "min-w-0 basis-28 flex-1" },
    { key: "status", label: "Status", type: "select", options: ["Planned", "Pending", "In Progress", "Completed"].map((s) => ({ value: s, label: statusLabel(s) })), width: "min-w-0 basis-32 flex-1" },
  ],
  risks: [
    { key: "title", label: "Risk", placeholder: "What could happen" },
    { key: "description", label: "Detail", placeholder: "When and how it would hurt", width: "min-w-0 basis-full" },
  ],
  requirements: [{ key: "text", label: "Requirement", placeholder: "Something the result must do or meet" }],
};
const NAME_KEY = { objectives: "label", milestones: "name", risks: "title", requirements: "text" };
const PREFIX = { objectives: "obj", milestones: "mile", successCriteria: "sc", risks: "risk", requirements: "req" };
const EMPTY = {
  objectives: ["Add what you'll change and by how much.", "Phone bookings down 40%"],
  milestones: ["Add the moments people will ask about.", "Pilot live in Leeds, 2 Feb"],
  successCriteria: ["Add things someone could tick off at the end.", "Patients can book without calling"],
  risks: ["Add what could go wrong.", "Double bookings during the switch"],
  requirements: ["Add what the result must do or meet.", "Works with our practice management system"],
};

export default function ProjectCharter() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="project_charter" loading={loading} error={error} onRetry={reload} />;

  const completion = computeCompletion(data);
  const steps = SECTIONS.map((s) => ({ key: s.key, label: s.label, done: sectionDone(data, s.key) }));
  const firstEmpty = SECTIONS.find((s) => !sectionDone(data, s.key));
  const current = picked || firstEmpty?.key || SECTIONS[0].key;
  const setList = (key, next) => update((d) => ({ ...d, [key]: next }));
  const append = (key, item) => update((d) => ({ ...d, [key]: [...arr(d[key]), { id: `${PREFIX[key]}${Date.now()}`, ...item }] }));

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type === "add_risk" && String(p.title || "").trim()) {
      append("risks", { title: String(p.title).trim(), description: String(p.description || "").trim() });
      return true;
    }
    if (s.action?.type === "add_requirement" && String(p.text || "").trim()) {
      append("requirements", { text: String(p.text).trim() });
      return true;
    }
    return false;
  }

  const criteria = arr(data.successCriteria);

  return (
    <FrameworkFrame
      tool="project_charter"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`pc-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Charter complete" value={`${completion}%`} sub={firstEmpty ? `Next: ${firstEmpty.next}.` : "Every section has something in it."} />

        <section id="pc-purpose" aria-labelledby="pc-h-purpose" className={`${card} scroll-mt-4 p-4`}>
          <h2 id="pc-h-purpose" className="mb-2 text-[15px] font-semibold text-ink">Purpose</h2>
          <textarea aria-label="Purpose" rows={3} value={data.purpose ?? ""} placeholder="Why this project exists and who benefits, in two sentences" onChange={(e) => update((d) => ({ ...d, purpose: e.target.value }))} className={`${input} resize-y`} />
          {!String(data.purpose || "").trim() && <EmptyHint example="Let patients book online, so reception spends less time on the phone" className="mt-2">Write why this project exists.</EmptyHint>}
        </section>

        {SECTIONS.slice(1).map((s) => (
          <section key={s.key} id={`pc-${s.key}`} aria-labelledby={`pc-h-${s.key}`} className={`${card} scroll-mt-4 p-4`}>
            <h2 id={`pc-h-${s.key}`} className="mb-2 text-[15px] font-semibold text-ink">{s.label}</h2>
            {s.key === "successCriteria" ? (
              <ItemList
                label="Success criteria"
                items={criteria}
                onChange={(next) => setList("successCriteria", next)}
                fields={[{ key: "text", label: "Criterion" }, { key: "done", label: "Done", type: "toggle" }]}
                nameKey="text"
                idPrefix="sc"
                addLabel="Add a criterion"
                empty={EMPTY.successCriteria[0]}
                emptyExample={EMPTY.successCriteria[1]}
                renderItem={(c, i, set) => (
                  <label className="flex min-w-0 flex-1 items-center gap-2">
                    <input type="checkbox" aria-label={`Done, ${c.text || `criterion ${i + 1}`}`} checked={!!c.done} onChange={(e) => set({ done: e.target.checked })} className="accent-[var(--color-accent)]" />
                    <input aria-label={`Criterion ${i + 1}`} value={c.text ?? ""} placeholder="Something you could tick off" onChange={(e) => set({ text: e.target.value })} className={`${input} ${c.done ? "text-ink-3 line-through" : ""}`} />
                  </label>
                )}
              />
            ) : (
              <ItemList
                label={s.label}
                items={arr(data[s.key])}
                onChange={(next) => setList(s.key, next)}
                fields={FIELDS[s.key]}
                nameKey={NAME_KEY[s.key]}
                idPrefix={PREFIX[s.key]}
                addLabel={`Add ${s.key === "objectives" ? "an objective" : s.key === "milestones" ? "a milestone" : s.key === "risks" ? "a risk" : "a requirement"}`}
                empty={EMPTY[s.key][0]}
                emptyExample={EMPTY[s.key][1]}
              />
            )}
          </section>
        ))}
      </div>
    </FrameworkFrame>
  );
}
