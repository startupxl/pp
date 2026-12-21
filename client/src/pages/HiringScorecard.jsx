import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { card, btn, btnSm } from "../components/ui";
import { AnswerCard, EmptyHint, ItemList, LineField, NumberField, RatingField } from "../components/blocks";
import { has } from "../lib/text";
import { num, numOrNull } from "../lib/num";
import { analyzeHiring, withDefaults, DECISIONS } from "./hiring/model";

const COACH_ACTIONS = [
  { type: "add_criterion", label: "Add this criterion", payload: '{"label": "what to assess", "weight": 20}' },
];

const SECTION_IDS = { candidate: "hs-candidate", criteria: "hs-criteria", interviewers: "hs-interviewers", decision: "hs-decision" };

const INTERVIEWER_FIELDS = [
  { key: "name", label: "Name", type: "text", placeholder: "e.g. Jordan Smith" },
  { key: "round", label: "Round", type: "text", placeholder: "e.g. System design" },
  { key: "score", label: "Score", type: "number", suffix: "/ 10", width: "w-32 flex-none" },
  { key: "recommendation", label: "Recommendation", type: "text", placeholder: "e.g. Hire", width: "w-36 flex-none" },
];

const list = (v) => (Array.isArray(v) ? v : []);
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function AddCriterion({ onAdd }) {
  const [d, setD] = useState({ label: "", weight: "" });
  return (
    <form
      aria-label="Add a criterion"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.label.trim()) return;
        onAdd({ label: d.label.trim(), weight: num(d.weight) });
        setD({ label: "", weight: "" });
      }}
      className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_120px_auto]"
    >
      <input aria-label="New criterion" placeholder="e.g. Communication" value={d.label} onChange={(e) => setD((v) => ({ ...v, label: e.target.value }))} className={field} />
      <NumberField label="New criterion, weight" placeholder="Weight" suffix="%" value={d.weight} keepString onChange={(weight) => setD((v) => ({ ...v, weight }))} />
      <button type="submit" className={`${btn} ${btnSm} justify-center`}>
        <Icon name="add" className="text-[16px]" /> Add criterion
      </button>
    </form>
  );
}

export default function HiringScorecard() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="hiring_scorecard" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeHiring(data);
  const criteria = list(data.criteria);
  const interviewers = list(data.interviewers);
  const knownDecision = DECISIONS.some((d) => d.value === data.recommendation);

  const steps = [
    { key: "candidate", label: "Candidate", done: has(data.candidateName) && has(data.roleName) },
    { key: "criteria", label: "Criteria", done: criteria.length > 0 && criteria.every((c) => numOrNull(c?.rating) !== null && num(c.rating) >= 1) },
    { key: "interviewers", label: "Interviewers", done: interviewers.length > 0 },
    { key: "decision", label: "Decision", done: knownDecision },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || steps[0].key;

  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setCriterion = (i, patch) => update((d) => ({ ...d, criteria: list(d.criteria).map((c, j) => (j === i ? { ...c, ...patch } : c)) }));
  const removeCriterion = (i) => update((d) => ({ ...d, criteria: list(d.criteria).filter((_, j) => j !== i) }));
  const addCriterion = (c) => update((d) => ({ ...d, criteria: [...list(d.criteria), { id: `c${Date.now()}`, rating: "", ...c }] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_criterion") return false;
    const p = s.action.payload || {};
    const label = coachText(p.label);
    const weight = coachNumber(p.weight, 0);
    if (!label || weight === null) return false;
    addCriterion({ label, weight });
    return true;
  }

  const weightTotal = a.totalWeight;
  const hasInterviewers = interviewers.length > 0;

  return (
    <FrameworkFrame
      tool="hiring_scorecard"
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
        <AnswerCard
          label="Weighted score"
          value={a.weightedScore.toFixed(1)}
          unit="/ 10"
          sub={`${a.ratedCount < criteria.length ? `Based on ${a.ratedCount} of ${criteria.length} criteria. ` : ""}${hasInterviewers ? `Interviewers average ${a.avgInterviewerScore.toFixed(1)} / 10. ${a.consensus}` : "Add interviewers to compare their scores."}`}
        />

        <section id={SECTION_IDS.candidate} className={`${card} scroll-mt-24 p-4`} aria-labelledby="hs-candidate-h">
          <h2 id="hs-candidate-h" className="mb-2 text-[15px] font-bold text-ink">Candidate</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-[13px] text-ink-3">
              Candidate
              <input value={String(data.candidateName ?? "")} placeholder="e.g. Priya Raman" onChange={(e) => set({ candidateName: e.target.value })} className={field} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-ink-3">
              Role
              <input value={String(data.roleName ?? "")} placeholder="e.g. Senior backend engineer" onChange={(e) => set({ roleName: e.target.value })} className={field} />
            </label>
          </div>
        </section>

        <section id={SECTION_IDS.criteria} className={`${card} scroll-mt-24 p-4`} aria-labelledby="hs-criteria-h">
          <h2 id="hs-criteria-h" className="text-[15px] font-bold text-ink">Criteria</h2>
          <p className="mb-2 text-[13px] text-ink-3">What matters for this role, how much it counts, and how they did (1 to 5).</p>
          {criteria.length === 0 ? (
            <EmptyHint example="System design, 40%, rated 4 of 5">Add the first thing you're assessing.</EmptyHint>
          ) : (
            <ul aria-label="Criteria" className="flex flex-col gap-2">
              {criteria.map((c, i) => {
                const name = String(c?.label ?? "").trim() || `criterion ${i + 1}`;
                return (
                  <li key={i} className="grid grid-cols-[minmax(0,1fr)_32px] items-center gap-2 rounded-[12px] border border-line p-2.5 sm:grid-cols-[minmax(0,1fr)_110px_auto_32px]">
                    <LineField label={`Criterion ${i + 1}`} value={String(c?.label ?? "")} onChange={(label) => setCriterion(i, { label })} className="col-start-1 row-start-1 w-full" />
                    <div className="col-span-2 row-start-2 flex items-center gap-3 sm:contents">
                      <NumberField label={`Weight, ${name}`} suffix="%" min="0" max="100" value={c?.weight} onChange={(weight) => setCriterion(i, { weight })} className="w-28 sm:col-start-2 sm:row-start-1 sm:w-auto" />
                      <RatingField label={`Rating, ${name}`} value={c?.rating} onChange={(rating) => setCriterion(i, { rating })} className="sm:col-start-3 sm:row-start-1" />
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove criterion ${i + 1}`}
                      onClick={() => removeCriterion(i)}
                      className="col-start-2 row-start-1 grid h-8 w-8 place-items-center justify-self-end rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag sm:col-start-4"
                    >
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {criteria.length > 0 && (
            <p className={`mt-2 text-[13px] ${weightTotal === 100 ? "text-ink-3" : "text-warn"}`}>Weights add up to {Math.round(weightTotal * 10) / 10}%</p>
          )}
          <AddCriterion onAdd={addCriterion} />
        </section>

        <section id={SECTION_IDS.interviewers} className={`${card} scroll-mt-24 p-4`} aria-labelledby="hs-int-h">
          <h2 id="hs-int-h" className="mb-2 text-[15px] font-bold text-ink">Interviewers</h2>
          <ItemList label="Interviewers" itemLabel="interviewer" items={interviewers} onChange={(items) => set({ interviewers: items })} fields={INTERVIEWER_FIELDS} nameKey="name" idPrefix="i" addLabel="Add interviewer" empty="Who interviewed them?" />
        </section>

        <section id={SECTION_IDS.decision} className={`${card} scroll-mt-24 p-4`} aria-labelledby="hs-decision-h">
          <h2 id="hs-decision-h" className="mb-2 text-[15px] font-bold text-ink">Decision</h2>
          <div role="radiogroup" aria-label="Decision" className="flex flex-wrap gap-2">
            {DECISIONS.map((d) => {
              const on = data.recommendation === d.value;
              const tone = d.value === "no_hire" ? "border-flag bg-flag-tint text-flag" : "border-accent bg-accent-tint text-accent";
              return (
                <label key={d.value} className={`flex cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-2 text-sm font-semibold ${on ? tone : "border-line-2 text-ink-2 hover:bg-bg-soft"}`}>
                  <input type="radio" name="hs-decision" value={d.value} checked={on} onChange={() => set({ recommendation: d.value })} className="accent-accent" />
                  {d.label}
                </label>
              );
            })}
          </div>
          <label className="mt-4 flex flex-col gap-1 text-[13px] text-ink-3">
            Notes
            <textarea
              rows={4}
              value={String(data.notes ?? "")}
              placeholder="What tipped it, and anything to check in references"
              onChange={(e) => set({ notes: e.target.value })}
              className={`${field} resize-y`}
            />
          </label>
        </section>
      </div>
    </FrameworkFrame>
  );
}
