import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint } from "../components/blocks";
import { btn, btnPrimary, btnSm, card } from "../components/ui";

const COACH_ACTIONS = [
  { type: "add_assumption", label: "Add this assumption", payload: '{"text": "the assumption"}' },
  { type: "add_truth", label: "Add this truth", payload: '{"text": "the truth", "description": "why it holds"}' },
];
const field = "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const str = (v) => (typeof v === "string" ? v : "");

function Column({ id, n, title, hint, active, children }) {
  return (
    <section id={`fp-${id}`} aria-labelledby={`fp-${id}-h`} className={`${card} flex min-w-0 flex-col gap-3 p-4 ${active ? "border-accent" : ""}`}>
      <div>
        <div className="flex items-baseline gap-2">
          <span className="mono text-[13px] text-ink-3">{n}</span>
          <h2 id={`fp-${id}-h`} className="text-[15px] font-semibold text-ink">{title}</h2>
        </div>
        <p className="text-[13px] text-ink-3">{hint}</p>
      </div>
      {children}
    </section>
  );
}

export default function FirstPrinciples() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [picked, setPicked] = useState(null);
  const [draft, setDraft] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="first_principles" loading={loading} error={error} onRetry={reload} />;

  const assumptions = Array.isArray(data.assumptions) ? data.assumptions : [];
  const truths = Array.isArray(data.truths) ? data.truths : [];
  const solution = data.solution && typeof data.solution === "object" ? data.solution : {};
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setTruth = (i, patch) => set({ truths: truths.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  const setSolution = (patch) => update((d) => ({ ...d, solution: { ...(d.solution || {}), ...patch } }));
  const newTruth = (titleText, derivedFrom = null, description = "") => ({ id: `t${Date.now()}`, title: titleText, description, derivedFrom });

  const steps = [
    { key: "assumptions", label: "Assumptions", done: assumptions.length > 0 || truths.some((t) => t.derivedFrom) },
    { key: "truths", label: "Fundamental truths", done: truths.length > 0 },
    { key: "solution", label: "Build from scratch", done: Boolean(str(solution.title).trim()) },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || "solution";

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    const t = String(p.text || p.title || "").trim();
    if (!t) return false;
    if (s.action?.type === "add_assumption") {
      set({ assumptions: [...assumptions, { id: `a${Date.now()}`, text: t }] });
      return true;
    }
    if (s.action?.type === "add_truth") {
      set({ truths: [...truths, newTruth(t, null, String(p.description || ""))] });
      return true;
    }
    return false;
  }

  return (
    <FrameworkFrame
      tool="first_principles"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`fp-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="What you'd build from scratch">
          <p className="text-lg font-semibold leading-snug">{str(solution.title).trim() || "Break assumptions down to truths, then describe what you'd build from those truths alone."}</p>
          {str(solution.description).trim() && <p className="mt-1 text-sm text-line-2">{solution.description}</p>}
          <p className="mt-2 text-xs text-line-2">
            {assumptions.length} {assumptions.length === 1 ? "assumption" : "assumptions"} left to challenge, {truths.length} {truths.length === 1 ? "truth" : "truths"} found
          </p>
        </AnswerCard>

        <div className="grid gap-4 lg:grid-cols-3">
          <Column id="assumptions" n="1" title="Assumptions we're making" hint="What everyone in your field takes for granted. Challenge each one." active={current === "assumptions"}>
            {assumptions.length === 0 && <EmptyHint example="“Patients prefer to phone”">Add a belief people rarely question.</EmptyHint>}
            <ul className="flex flex-col gap-2">
              {assumptions.map((a, i) => (
                <li key={i} className="flex items-start gap-2 rounded-[10px] border border-line px-2.5 py-2">
                  <span className="min-w-0 flex-1 text-sm text-ink">{a.text}</span>
                  <button type="button" aria-label={`Challenge: ${a.text}`} onClick={() => set({ assumptions: assumptions.filter((_, j) => j !== i), truths: [...truths, newTruth("", a.text)] })} className={`${btn} ${btnSm} flex-none`}>
                    Challenge
                  </button>
                  <button type="button" aria-label={`Remove ${a.text}`} onClick={() => set({ assumptions: assumptions.filter((_, j) => j !== i) })} className="grid h-7 w-7 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                    <Icon name="close" className="text-[17px]" />
                  </button>
                </li>
              ))}
            </ul>
            <form
              aria-label="Add an assumption"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                set({ assumptions: [...assumptions, { id: `a${Date.now()}`, text: draft.trim() }] });
                setDraft("");
              }}
              className="mt-auto flex gap-2"
            >
              <input aria-label="New assumption" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add an assumption" className={field} />
              <button type="submit" aria-label="Add assumption" className={btnPrimary}><Icon name="add" className="text-[18px]" /></button>
            </form>
          </Column>

          <Column id="truths" n="2" title="Fundamental truths" hint="What you can prove with physics, maths or hard data." active={current === "truths"}>
            {truths.length === 0 && <EmptyHint example="“A slot is either free or it isn't”">Challenge an assumption, or add a truth directly.</EmptyHint>}
            <ul className="flex flex-col gap-2">
              {truths.map((t, i) => {
                const name = str(t.title).trim() || `truth ${i + 1}`;
                return (
                  <li key={i} className="flex flex-col gap-1.5 rounded-[10px] border border-line p-2.5">
                    <div className="flex items-center gap-2">
                      <input aria-label={`Truth, ${name}`} value={str(t.title)} onChange={(e) => setTruth(i, { title: e.target.value })} placeholder="State the truth" className={`${field} font-semibold`} />
                      <button type="button" aria-label={`Remove ${name}`} onClick={() => set({ truths: truths.filter((_, j) => j !== i) })} className="grid h-7 w-7 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                        <Icon name="close" className="text-[17px]" />
                      </button>
                    </div>
                    <textarea aria-label={`Why it's true, ${name}`} value={str(t.description)} onChange={(e) => setTruth(i, { description: e.target.value })} rows={2} placeholder="Evidence or reasoning" className={`${field} resize-y`} />
                    {t.derivedFrom && <p className="text-xs text-ink-3">Replaces: <span className="text-ink-2">{t.derivedFrom}</span></p>}
                  </li>
                );
              })}
            </ul>
            <button type="button" onClick={() => set({ truths: [...truths, newTruth("")] })} className="mt-auto inline-flex items-center gap-1.5 self-start rounded-[10px] px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-tint">
              <Icon name="add" className="text-[18px]" /> Add a truth
            </button>
          </Column>

          <Column id="solution" n="3" title="Build from scratch" hint="Using only the truths, what would you build?" active={current === "solution"}>
            <input aria-label="Solution" value={str(solution.title)} onChange={(e) => setSolution({ title: e.target.value })} placeholder="e.g. Self-service booking with a live diary" className={`${field} font-semibold`} />
            <textarea aria-label="How it works" value={str(solution.description)} onChange={(e) => setSolution({ description: e.target.value })} rows={5} placeholder="How it works, and which truths it rests on" className={`${field} resize-y`} />
            {solution.initializedAt ? (
              <p className="flex items-center gap-1.5 text-xs text-success-ink"><Icon name="check_circle" className="text-[16px]" />Ready to build since {new Date(solution.initializedAt).toLocaleDateString()}</p>
            ) : (
              <button type="button" disabled={!str(solution.title).trim()} onClick={() => setSolution({ initializedAt: new Date().toISOString() })} className={`${btn} self-start disabled:opacity-50`}>
                Mark ready to build
              </button>
            )}
          </Column>
        </div>
      </div>
    </FrameworkFrame>
  );
}
