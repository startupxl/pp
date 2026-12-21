import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { EVIDENCE_KINDS, STAGES, computeConfidence, confidenceLabel, statusLabel } from "./hypothesis/model";

const COACH_ACTIONS = [{ type: "add_assumption", label: "Add this assumption", payload: '{"text": "the assumption to test"}' }];
const field = "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const str = (v) => (typeof v === "string" ? v : "");
const STAGE_TONE = { "in-validation": "bg-white/15 text-white", validated: "bg-success text-white", invalidated: "bg-flag text-white" };

function Section({ id, n, title, hint, active, children }) {
  return (
    <section aria-labelledby={`hy-${id}-h`} className={`${card} p-4 ${active ? "border-accent" : ""}`}>
      <div className="mb-3 flex items-baseline gap-2">
        <span className="mono text-[13px] text-ink-3">{n}</span>
        <h2 id={`hy-${id}-h`} className="text-[15px] font-semibold text-ink">{title}</h2>
      </div>
      {hint && <p className="-mt-2 mb-3 text-[13px] text-ink-3">{hint}</p>}
      {children}
    </section>
  );
}

export default function Hypothesis() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [picked, setPicked] = useState(null);
  const [assumption, setAssumption] = useState("");
  const [ev, setEv] = useState({ name: "", kind: "data", note: "" });

  if (loading || notFound || !data) return <FramePlaceholder tool="hypothesis" loading={loading} error={error} onRetry={reload} />;

  const assumptions = Array.isArray(data.assumptions) ? data.assumptions : [];
  const evidence = Array.isArray(data.evidence) ? data.evidence : [];
  const testDesign = data.testDesign && typeof data.testDesign === "object" ? data.testDesign : {};
  const success = data.successCriteria && typeof data.successCriteria === "object" ? data.successCriteria : {};
  const stage = data.stage || "in-validation";
  const confidence = computeConfidence(assumptions, evidence);
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setIn = (key, patch) => update((d) => ({ ...d, [key]: { ...(d[key] || {}), ...patch } }));
  const addAssumption = (text) => set({ assumptions: [...assumptions, { id: `a${Date.now()}`, text, validated: false }] });

  const steps = [
    { key: "state", label: "State it", done: Boolean(str(data.hypothesis).trim()) },
    { key: "assumptions", label: "Assumptions", done: assumptions.length > 0 },
    { key: "test", label: "Design the test", done: Boolean(str(testDesign.methodology).trim() || str(success.primaryMetric).trim()) },
    { key: "evidence", label: "Evidence", done: evidence.length > 0 },
    { key: "decide", label: "Decide", done: stage !== "in-validation" },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || "decide";

  function applySuggestion(s) {
    const t = String(s.action?.payload?.text || "").trim();
    if (s.action?.type !== "add_assumption" || !t) return false;
    addAssumption(t);
    return true;
  }

  return (
    <FrameworkFrame
      tool="hypothesis"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`hy-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Your hypothesis">
          <p className="text-lg font-semibold leading-snug">{str(data.hypothesis).trim() || "Write your hypothesis below: who will do what, by how much, by when."}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-full px-2.5 py-1 font-semibold ${STAGE_TONE[stage] || STAGE_TONE["in-validation"]}`}>{statusLabel(stage)}</span>
            <span className="text-line-2">{confidenceLabel(confidence)}: <b className="mono text-white">{confidence}</b> of 100</span>
          </div>
        </AnswerCard>

        <div id="hy-state">
          <Section id="state" n="1" title="State it" hint="Who will do what, by how much, by when." active={current === "state"}>
            <textarea aria-label="Hypothesis" value={str(data.hypothesis)} onChange={(e) => set({ hypothesis: e.target.value })} onFocus={() => setPicked("state")} rows={3} placeholder="For example: If we offer lapsed customers a 2-meal plan at £24, 15% will reactivate within 30 days." className={`${field} resize-y`} />
          </Section>
        </div>

        <div id="hy-assumptions">
          <Section id="assumptions" n="2" title="Assumptions" hint="What must be true for the hypothesis to hold? Test the riskiest first." active={current === "assumptions"}>
            {assumptions.length === 0 && <EmptyHint example="“Price, not taste, is why customers left”" className="mb-2">Add the first thing that must be true.</EmptyHint>}
            <ul className="flex flex-col gap-2">
              {assumptions.map((a, i) => (
                <li key={i} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-2">
                  <button
                    type="button"
                    aria-pressed={Boolean(a.validated)}
                    aria-label={`Validated: ${a.text}`}
                    onClick={() => set({ assumptions: assumptions.map((x, j) => (j === i ? { ...x, validated: !x.validated } : x)) })}
                    className={`grid h-6 w-6 flex-none place-items-center rounded-full border ${a.validated ? "border-success bg-success text-white" : "border-line-2 text-transparent hover:border-ink-3"}`}
                  >
                    <Icon name="check" className="text-[15px]" />
                  </button>
                  <span className={`min-w-0 flex-1 text-sm ${a.validated ? "text-ink-2" : "text-ink"}`}>{a.text}</span>
                  <button type="button" aria-label={`Remove ${a.text}`} onClick={() => set({ assumptions: assumptions.filter((_, j) => j !== i) })} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                    <Icon name="close" className="text-[17px]" />
                  </button>
                </li>
              ))}
            </ul>
            <form
              aria-label="Add an assumption"
              onSubmit={(e) => {
                e.preventDefault();
                if (!assumption.trim()) return;
                addAssumption(assumption.trim());
                setAssumption("");
              }}
              className="mt-2 flex gap-2"
            >
              <input aria-label="New assumption" value={assumption} onChange={(e) => setAssumption(e.target.value)} placeholder="Add an assumption" className={field} />
              <button type="submit" className={btnPrimary}>Add</button>
            </form>
          </Section>
        </div>

        <div id="hy-test">
          <Section id="test" n="3" title="Design the test" hint="Set what success means before you look at any results." active={current === "test"}>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs text-ink-3">How you'll test it<input aria-label="How you'll test it" value={str(testDesign.methodology)} onChange={(e) => setIn("testDesign", { methodology: e.target.value })} placeholder="e.g. Email offer to half of lapsed customers" className={field} /></label>
              <label className="flex flex-col gap-1 text-xs text-ink-3">How long<input aria-label="How long" value={str(testDesign.duration)} onChange={(e) => setIn("testDesign", { duration: e.target.value })} placeholder="e.g. 30 days" className={field} /></label>
              <label className="flex flex-col gap-1 text-xs text-ink-3 md:col-span-2">Notes<textarea aria-label="Test notes" value={str(testDesign.note)} onChange={(e) => setIn("testDesign", { note: e.target.value })} rows={2} placeholder="e.g. Hold out the other half as a control" className={`${field} resize-y`} /></label>
              <label className="flex flex-col gap-1 text-xs text-ink-3">Main success measure<input aria-label="Main success measure" value={str(success.primaryMetric)} onChange={(e) => setIn("successCriteria", { primaryMetric: e.target.value })} placeholder="e.g. 15% reactivation" className={field} /></label>
              <label className="flex flex-col gap-1 text-xs text-ink-3">What it counts<input aria-label="What the main measure counts" value={str(success.primaryMetricDetail)} onChange={(e) => setIn("successCriteria", { primaryMetricDetail: e.target.value })} placeholder="What is being measured?" className={field} /></label>
              <label className="flex flex-col gap-1 text-xs text-ink-3">Adoption goal<input aria-label="Adoption goal" value={str(success.adoptionGoal)} onChange={(e) => setIn("successCriteria", { adoptionGoal: e.target.value })} placeholder="e.g. more than 60% stay 4 weeks" className={field} /></label>
              <label className="flex flex-col gap-1 text-xs text-ink-3">What it counts<input aria-label="What the adoption goal counts" value={str(success.adoptionGoalDetail)} onChange={(e) => setIn("successCriteria", { adoptionGoalDetail: e.target.value })} placeholder="What is being measured?" className={field} /></label>
            </div>
          </Section>
        </div>

        <div id="hy-evidence">
          <Section id="evidence" n="4" title="Evidence" hint="Each piece of evidence says where it came from." active={current === "evidence"}>
            {evidence.length === 0 && <EmptyHint example="“Exit survey, 1,240 replies”" className="mb-2">Add what you've learned so far.</EmptyHint>}
            <ul className="flex flex-col gap-2">
              {evidence.map((x, i) => {
                const kind = EVIDENCE_KINDS.find((k) => k.value === x.kind) || EVIDENCE_KINDS[3];
                return (
                  <li key={i} className="flex items-start gap-2 rounded-[10px] border border-line px-2.5 py-2">
                    <Icon name={kind.icon} className="mt-0.5 text-[18px] text-accent" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">{x.name}</p>
                      <p className="text-xs text-ink-3">{x.note || kind.label}</p>
                    </div>
                    <button type="button" aria-label={`Remove ${x.name}`} onClick={() => set({ evidence: evidence.filter((_, j) => j !== i) })} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <form
              aria-label="Add evidence"
              onSubmit={(e) => {
                e.preventDefault();
                if (!ev.name.trim()) return;
                set({ evidence: [...evidence, { id: `e${Date.now()}`, ...ev, name: ev.name.trim() }] });
                setEv({ name: "", kind: "data", note: "" });
              }}
              className="mt-2 flex flex-wrap gap-2"
            >
              <input aria-label="Evidence name" value={ev.name} onChange={(e) => setEv((v) => ({ ...v, name: e.target.value }))} placeholder="What you found" className={`${field} flex-[2_1_180px]`} />
              <select aria-label="Kind of evidence" value={ev.kind} onChange={(e) => setEv((v) => ({ ...v, kind: e.target.value }))} className={`${field} flex-[1_1_140px]`}>
                {EVIDENCE_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
              </select>
              <input aria-label="Evidence note" value={ev.note} onChange={(e) => setEv((v) => ({ ...v, note: e.target.value }))} placeholder="Note (optional)" className={`${field} flex-[2_1_180px]`} />
              <button type="submit" className={btnPrimary}>Add</button>
            </form>
          </Section>
        </div>

        <div id="hy-decide">
          <Section id="decide" n="5" title="Decide" hint="Once the test is done, record what it showed." active={current === "decide"}>
            <div role="radiogroup" aria-label="Stage" className="flex flex-wrap gap-2">
              {STAGES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  role="radio"
                  aria-checked={stage === s.value}
                  onClick={() => set({ stage: s.value })}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${stage === s.value ? "border-accent bg-accent-tint text-accent" : "border-line-2 text-ink-2 hover:border-ink-3"}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
