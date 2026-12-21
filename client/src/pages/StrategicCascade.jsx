import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard } from "../components/blocks";
import { card } from "../components/ui";
import { ADVANTAGE_OPTIONS, CHOICES, isComplete, statement } from "./strategicCascade/model";

const COACH_ACTIONS = [{ type: "set_choice", label: "Use this", payload: `{"choice": one of ${JSON.stringify(CHOICES.map((c) => c.key))}, "text": "the text to add"}` }];
const field = "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-tint)] focus:outline-none";
const KEYS = new Set(CHOICES.map((c) => c.key));

export default function StrategicCascade() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [picked, setPicked] = useState(null);
  const [tag, setTag] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="strategic_cascade" loading={loading} error={error} onRetry={reload} />;

  const steps = data.steps && typeof data.steps === "object" ? data.steps : {};
  const setStep = (key, patch) => update((d) => ({ ...d, steps: { ...(d.steps || {}), [key]: { ...(d.steps?.[key] || {}), ...patch } } }));
  const frameSteps = CHOICES.map((c) => ({ key: c.key, label: c.short, done: isComplete(c, steps[c.key]) }));
  const current = picked || frameSteps.find((s) => !s.done)?.key || "managementSystems";
  const sentence = statement(steps);
  const tags = Array.isArray(steps.whereToPlay?.tags) ? steps.whereToPlay.tags : [];

  function goTo(key) {
    setPicked(key);
    document.getElementById(`sc-${key}`)?.focus();
  }

  function applySuggestion(s) {
    const { choice, text } = s.action?.payload || {};
    const t = String(text || "").trim();
    if (s.action?.type !== "set_choice" || !KEYS.has(choice) || !t) return false;
    const cur = steps[choice] || {};
    if (choice === "whereToPlay") setStep(choice, { tags: [...tags, t] });
    else if (choice === "howToWin") setStep(choice, { description: cur.description ? `${cur.description}\n${t}` : t });
    else setStep(choice, { value: cur.value ? `${cur.value}\n${t}` : t });
    return true;
  }

  function addTag(e) {
    e.preventDefault();
    if (!tag.trim()) return;
    setStep("whereToPlay", { tags: [...tags, tag.trim()] });
    setTag("");
  }

  return (
    <FrameworkFrame
      tool="strategic_cascade"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={frameSteps}
      currentStep={current}
      onStepChange={goTo}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Your strategy in one sentence">
          <p className="text-lg font-semibold leading-snug">{sentence || "Make the first three choices (aspiration, where to play, how to win) and your strategy appears here."}</p>
        </AnswerCard>

        <ol className="flex flex-col gap-3">
          {CHOICES.map((c, i) => {
            const step = steps[c.key] || {};
            const done = isComplete(c, step);
            return (
              <li key={c.key} className={`${card} relative p-4 ${current === c.key ? "border-accent" : ""}`} style={{ marginLeft: `min(${i * 16}px, ${i * 4}vw)` }}>
                <div className="mb-2 flex items-start gap-3">
                  <span aria-hidden="true" className={`grid h-7 w-7 flex-none place-items-center rounded-full border text-xs font-bold ${done ? "border-success bg-success text-white" : "border-line-2 text-ink-3"}`}>
                    {done ? <Icon name="check" className="text-[15px]" /> : i + 1}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold text-ink">{c.label}</h2>
                    <p className="text-[13px] text-ink-3">{c.question}</p>
                  </div>
                </div>

                {c.kind === "text" && (
                  <textarea id={`sc-${c.key}`} aria-label={c.label} value={step.value || ""} onChange={(e) => setStep(c.key, { value: e.target.value })} onFocus={() => setPicked(c.key)} rows={2} placeholder={`For example: ${c.example}`} className={`${field} resize-y`} />
                )}

                {c.kind === "tags" && (
                  <div>
                    <ul aria-label="Where you'll play" className="mb-2 flex flex-wrap gap-1.5">
                      {tags.map((t, j) => (
                        <li key={j} className="inline-flex items-center gap-1 rounded-full bg-accent-tint py-1 pl-3 pr-1.5 text-sm text-accent">
                          {t}
                          <button type="button" aria-label={`Remove ${t}`} onClick={() => setStep("whereToPlay", { tags: tags.filter((_, k) => k !== j) })} className="grid h-5 w-5 place-items-center rounded-full hover:bg-white">
                            <Icon name="close" className="text-[14px]" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <form onSubmit={addTag} aria-label="Add where you'll play" className="flex gap-2">
                      <input id="sc-whereToPlay" aria-label="Where to play" value={tag} onChange={(e) => setTag(e.target.value)} onFocus={() => setPicked(c.key)} placeholder="Add a customer group, region or channel, then press Enter" className={field} />
                    </form>
                  </div>
                )}

                {c.kind === "howToWin" && (
                  <div className="grid gap-2 md:grid-cols-2">
                    <label className="flex flex-col gap-1 text-xs text-ink-3">
                      Main advantage
                      <select aria-label="Main advantage" value={step.advantage || ADVANTAGE_OPTIONS[0]} onChange={(e) => setStep(c.key, { advantage: e.target.value })} className={field}>
                        {ADVANTAGE_OPTIONS.map((o) => <option key={o}>{o}</option>)}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-ink-3">
                      What customers value most
                      <input aria-label="What customers value most" value={step.valueDriver || ""} onChange={(e) => setStep(c.key, { valueDriver: e.target.value })} placeholder="e.g. exam pass rates" className={field} />
                    </label>
                    <textarea id="sc-howToWin" aria-label="How to win" value={step.description || ""} onChange={(e) => setStep(c.key, { description: e.target.value })} onFocus={() => setPicked(c.key)} rows={2} placeholder={`For example: ${c.example}`} className={`${field} resize-y md:col-span-2`} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </FrameworkFrame>
  );
}
