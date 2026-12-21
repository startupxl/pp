import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, Stat } from "../components/blocks";
import { card } from "../components/ui";
import { analyzeInitiative } from "./initiativeWorkshop/model";

const PARTS = [
  { key: "what", label: "What", question: "What is the initiative? Two or three sentences a new hire would understand.", example: "A click-and-collect counter in our 40 largest stores, live by March" },
  { key: "why", label: "Why", question: "Why does it matter now? Link it to a goal or a number.", example: "18% of online orders are abandoned at the delivery fee step" },
  { key: "how", label: "How", question: "What are the first steps, and who owns them?", example: "Pilot in 5 stores in January, then roll out in two waves" },
];
const COACH_ACTIONS = [{ type: "set_part", label: "Use this", payload: `{"part": one of ${JSON.stringify(PARTS.map((p) => p.key))}, "text": "the text to add"}` }];
const str = (v) => (typeof v === "string" ? v : "");

export default function InitiativeWorkshop() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="initiative_workshop" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeInitiative(data);
  const set = (key, v) => update((d) => ({ ...d, [key]: v }));
  const steps = PARTS.map((p) => ({ key: p.key, label: p.label, done: Boolean(str(data[p.key]).trim()) }));
  const current = picked || steps.find((s) => !s.done)?.key || "how";
  const missing = steps.filter((s) => !s.done).map((s) => s.label.toLowerCase());

  function applySuggestion(s) {
    const { part, text } = s.action?.payload || {};
    const t = String(text || "").trim();
    if (s.action?.type !== "set_part" || !PARTS.some((p) => p.key === part) || !t) return false;
    const cur = str(data[part]).trim();
    set(part, cur ? `${cur}\n${t}` : t);
    return true;
  }

  return (
    <FrameworkFrame
      tool="initiative_workshop"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`iw-${k}`)?.focus();
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 lg:grid-cols-[1.8fr_1fr]">
          <AnswerCard label="The initiative in one go">
            <p className="text-base font-semibold leading-snug">
              {a.pitch || `Fill in ${missing.length > 1 ? `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}` : missing[0]} to see it in one go.`}
            </p>
          </AnswerCard>
          <Stat label="Clarity" value={a.hasContent ? `${a.clarity} of 100` : "—"} sub="Higher with all three parts and real numbers; lower with jargon" />
        </div>

        {(a.jargon?.length > 0 || a.biasStatus === "Flagged") && (
          <p className="flex items-start gap-2 rounded-[10px] border border-warn/30 bg-warn-tint px-3 py-2 text-sm text-warn">
            <Icon name="warning" className="mt-0.5 text-[18px]" />
            <span>
              {a.jargon?.length > 0 && <>Replace jargon with plain words: {a.jargon.join(", ")}. </>}
              {a.biasStatus === "Flagged" && <>Soften absolute claims: {a.absoluteHits.join(", ")}.</>}
            </span>
          </p>
        )}

        <ol className="grid gap-3 lg:grid-cols-3">
          {PARTS.map((p, i) => (
            <li key={p.key} className={`${card} flex flex-col gap-2 p-4 ${current === p.key ? "border-accent" : ""}`}>
              <div className="flex items-baseline gap-2">
                <span className="mono text-[13px] text-ink-3">{i + 1}</span>
                <h2 className="text-[15px] font-semibold text-ink">{p.label}</h2>
              </div>
              <p className="text-[13px] text-ink-3">{p.question}</p>
              <textarea
                id={`iw-${p.key}`}
                aria-label={p.label}
                value={str(data[p.key])}
                onChange={(e) => set(p.key, e.target.value)}
                onFocus={() => setPicked(p.key)}
                rows={5}
                placeholder={`For example: ${p.example}`}
                className="w-full resize-y rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none"
              />
            </li>
          ))}
        </ol>
      </div>
    </FrameworkFrame>
  );
}
