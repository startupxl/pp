import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { notes } from "../lib/text";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { card, btn, btnSm } from "../components/ui";
import { AnswerCard, EmptyHint, LineField, NumberField, StringList } from "../components/blocks";
import { num } from "../lib/num";
import { analyzeJtbd, withDefaults } from "./jtbd/model";

const COACH_ACTIONS = [
  { type: "add_job_story", label: "Add this job story", payload: '{"when": "the situation", "want": "the motivation", "so": "the outcome"}' },
  { type: "add_opportunity", label: "Score this opportunity", payload: '{"name": "the outcome", "importance": 1, "satisfaction": 1}' },
];

const JOBS = [
  { key: "functionalJobs", label: "Functional", prompt: "The task they need done.", placeholder: "e.g. Fill cancelled slots fast" },
  { key: "emotionalJobs", label: "Emotional", prompt: "How they want to feel.", placeholder: "e.g. Feel in control" },
  { key: "socialJobs", label: "Social", prompt: "How they want to be seen.", placeholder: "e.g. Look organised to patients" },
];

const SECTION_IDS = { stories: "jt-stories", jobs: "jt-jobs", opps: "jt-opps" };
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const list = (v) => (Array.isArray(v) ? v : []);
const clamp10 = (v) => Math.min(10, Math.max(1, Math.round(num(v)) || 1));
const text = (v) => String(v ?? "").trim();

function RemoveButton({ label, onClick }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid h-8 w-8 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
      <Icon name="close" className="text-[17px]" />
    </button>
  );
}

function AddStory({ onAdd }) {
  const [d, setD] = useState({ when: "", want: "", so: "" });
  return (
    <form
      aria-label="Add a job story"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.when.trim() && !d.want.trim() && !d.so.trim()) return;
        onAdd({ when: d.when.trim(), want: d.want.trim(), so: d.so.trim() });
        setD({ when: "", want: "", so: "" });
      }}
      className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]"
    >
      <input aria-label="New story, when" placeholder="When…" value={d.when} onChange={(e) => setD((v) => ({ ...v, when: e.target.value }))} className={field} />
      <input aria-label="New story, I want to" placeholder="I want to…" value={d.want} onChange={(e) => setD((v) => ({ ...v, want: e.target.value }))} className={field} />
      <input aria-label="New story, so that" placeholder="So that…" value={d.so} onChange={(e) => setD((v) => ({ ...v, so: e.target.value }))} className={field} />
      <button type="submit" className={`${btn} ${btnSm} justify-center`}>
        <Icon name="add" className="text-[16px]" /> Add story
      </button>
    </form>
  );
}

function AddOpportunity({ onAdd }) {
  const [d, setD] = useState({ name: "", importance: "", satisfaction: "" });
  return (
    <form
      aria-label="Add an opportunity"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.name.trim()) return;
        onAdd({ name: d.name.trim(), importance: clamp10(d.importance), satisfaction: clamp10(d.satisfaction) });
        setD({ name: "", importance: "", satisfaction: "" });
      }}
      className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_110px_110px_auto]"
    >
      <input aria-label="New opportunity" placeholder="e.g. Waitlist auto-fill" value={d.name} onChange={(e) => setD((v) => ({ ...v, name: e.target.value }))} className={`${field} col-span-2 sm:col-span-1`} />
      <NumberField label="New opportunity, importance" value={d.importance} keepString min="1" max="10" placeholder="1–10" onChange={(importance) => setD((v) => ({ ...v, importance }))} />
      <NumberField label="New opportunity, satisfaction" value={d.satisfaction} keepString min="1" max="10" placeholder="1–10" onChange={(satisfaction) => setD((v) => ({ ...v, satisfaction }))} />
      <button type="submit" className={`${btn} ${btnSm} col-span-2 justify-center sm:col-span-1`}>
        <Icon name="add" className="text-[16px]" /> Add opportunity
      </button>
    </form>
  );
}

export default function JtbdWorkshop() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="jtbd_workshop" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeJtbd(data);
  const stories = list(data.jobStories);
  const jobsCount = JOBS.reduce((s, j) => s + list(data[j.key]).length, 0);
  const steps = [
    { key: "stories", label: "Job stories", done: stories.length > 0 },
    { key: "jobs", label: "Jobs", done: jobsCount > 0 },
    { key: "opps", label: "Opportunities", done: a.opportunities.length > 0 },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || "stories";

  const setAt = (key, i, patch) => update((d) => ({ ...d, [key]: list(d[key]).map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const removeAt = (key, i) => update((d) => ({ ...d, [key]: list(d[key]).filter((_, j) => j !== i) }));
  const append = (key, prefix, item) => update((d) => ({ ...d, [key]: [...list(d[key]), { id: `${prefix}${Date.now()}`, ...item }] }));

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type === "add_job_story") {
      const story = { when: text(p.when), want: text(p.want), so: text(p.so) };
      if (!story.when && !story.want && !story.so) return false;
      append("jobStories", "j", story);
      return true;
    }
    if (s.action?.type === "add_opportunity") {
      const name = coachText(p.name);
      const importance = coachNumber(p.importance, 0);
      const satisfaction = coachNumber(p.satisfaction, 0);
      if (!name || importance === null || satisfaction === null) return false;
      append("opportunities", "o", { name, importance: clamp10(importance), satisfaction: clamp10(satisfaction) });
      return true;
    }
    return false;
  }

  const top = a.topOpportunity;

  return (
    <FrameworkFrame
      tool="jtbd_workshop"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(key) => {
        setPicked(key);
        document.getElementById(SECTION_IDS[key])?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        {top ? (
          <AnswerCard
            label="Top opportunity"
            value={text(top.name) || "Untitled opportunity"}
            valueClassName="text-[26px]"
            sub={`Score ${top.score} of 20. ${a.underservedCount} underserved, where importance beats satisfaction by 3 or more.`}
          />
        ) : (
          <AnswerCard label="Top opportunity">
            <p className="text-lg font-bold">Score an opportunity to see where to focus.</p>
          </AnswerCard>
        )}

        <section id={SECTION_IDS.stories} className={`${card} scroll-mt-24 p-4`} aria-labelledby="jt-stories-h">
          <h2 id="jt-stories-h" className="text-[15px] font-bold text-ink">Job stories</h2>
          <p className="mb-2 text-[13px] text-ink-3">A situation, a motivation and the outcome they want. No features.</p>
          {stories.length === 0 ? (
            <EmptyHint example="When a patient cancels last minute, I want to fill the slot from the waitlist, so that my day stays fully booked.">Write your first job story below.</EmptyHint>
          ) : (
            <ul aria-label="Job stories" className="flex flex-col gap-3">
              {stories.map((s, i) => (
                <li key={i} className="rounded-[12px] border border-line p-3">
                  <div className="flex items-start gap-2">
                    <div className="grid min-w-0 flex-1 gap-2 md:grid-cols-3">
                      <LineField label={`When, story ${i + 1}`} value={String(s?.when ?? "")} placeholder="When…" onChange={(when) => setAt("jobStories", i, { when })} />
                      <LineField label={`I want to, story ${i + 1}`} value={String(s?.want ?? "")} placeholder="I want to…" onChange={(want) => setAt("jobStories", i, { want })} />
                      <LineField label={`So that, story ${i + 1}`} value={String(s?.so ?? "")} placeholder="So that…" onChange={(so) => setAt("jobStories", i, { so })} />
                    </div>
                    <RemoveButton label={`Remove story ${i + 1}`} onClick={() => removeAt("jobStories", i)} />
                  </div>
                  <p className="mt-2 text-sm text-ink-2">
                    {`When ${text(s?.when) || "…"}, I want to ${text(s?.want) || "…"}, so that ${text(s?.so) || "…"}.`}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <AddStory onAdd={(story) => append("jobStories", "j", story)} />
        </section>

        <div id={SECTION_IDS.jobs} className="grid scroll-mt-24 gap-3 md:grid-cols-3">
          {JOBS.map((j) => (
            <section key={j.key} className={`${card} min-w-0 p-4`} aria-labelledby={`jt-${j.key}`}>
              <h2 id={`jt-${j.key}`} className="text-[15px] font-bold text-ink">{j.label} jobs</h2>
              <p className="mb-2 text-[13px] text-ink-3">{j.prompt}</p>
              <StringList label={j.label} items={notes(data[j.key])} onChange={(items) => update((d) => ({ ...d, [j.key]: items }))} placeholder={j.placeholder} />
            </section>
          ))}
        </div>

        <section id={SECTION_IDS.opps} className={`${card} scroll-mt-24 p-4`} aria-labelledby="jt-opps-h">
          <h2 id="jt-opps-h" className="text-[15px] font-bold text-ink">Opportunities</h2>
          <p className="mb-2 text-[13px] text-ink-3">Score each outcome from 1 to 10, using what customers told you. Score = importance + the gap to satisfaction.</p>
          {a.opportunities.length > 0 && (
            <div className="hidden border-b border-line pb-1.5 grid-cols-[minmax(0,1fr)_110px_110px_150px_32px] gap-2 text-xs text-ink-3 sm:grid" aria-hidden="true">
            <span />
            <span>Importance</span>
            <span>Satisfaction</span>
            <span className="text-right">Score</span>
            <span />
          </div>
          )}
          {a.opportunities.length === 0 ? (
            <EmptyHint example="Waitlist auto-fill: importance 9, satisfaction 3">Add an outcome customers care about below.</EmptyHint>
          ) : (
            <ul aria-label="Opportunities" className="flex flex-col divide-y divide-line">
              {a.opportunities.map((o, i) => {
                const name = text(o.name) || `opportunity ${i + 1}`;
                return (
                  <li key={i} className="grid grid-cols-2 items-center gap-2 py-2.5 sm:grid-cols-[minmax(0,1fr)_110px_110px_150px_32px]">
                    <LineField label={`Opportunity ${i + 1}`} value={String(o.name ?? "")} onChange={(v) => setAt("opportunities", i, { name: v })} className="col-span-2 sm:col-span-1" />
                    <div className="min-w-0">
                      <span className="mb-0.5 block text-xs text-ink-3 sm:hidden" aria-hidden="true">Importance</span>
                      <NumberField label={`Importance, ${name}`} value={list(data.opportunities)[i]?.importance} min="1" max="10" onChange={(importance) => setAt("opportunities", i, { importance: clamp10(importance) })} />
                    </div>
                    <div className="min-w-0">
                      <span className="mb-0.5 block text-xs text-ink-3 sm:hidden" aria-hidden="true">Satisfaction</span>
                      <NumberField label={`Satisfaction, ${name}`} value={list(data.opportunities)[i]?.satisfaction} min="1" max="10" onChange={(satisfaction) => setAt("opportunities", i, { satisfaction: clamp10(satisfaction) })} />
                    </div>
                    <div className="flex items-center gap-2 sm:justify-end">
                      <span className="mono text-sm font-semibold text-ink">{o.score}</span>
                      {o.underserved && <span className="rounded-full bg-accent-tint px-2 py-0.5 text-xs font-medium text-accent">Underserved</span>}
                    </div>
                    <RemoveButton label={`Remove opportunity ${i + 1}`} onClick={() => removeAt("opportunities", i)} />
                  </li>
                );
              })}
            </ul>
          )}
          <AddOpportunity onAdd={(o) => append("opportunities", "o", o)} />
        </section>
      </div>
    </FrameworkFrame>
  );
}
