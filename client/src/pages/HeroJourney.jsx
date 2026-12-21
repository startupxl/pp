import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, BeatField, StoryPreview } from "../components/blocks";
import { appendText, has, joinFilled } from "../lib/text";
import { actsFor, analyzeJourney, defaultStages } from "./heroJourney/model";

const COACH_ACTIONS = [
  { type: "add_to_stage", label: "Add to this stage", payload: '{"stage": "exact stage label, e.g. The Ordeal", "text": "what to add"}' },
];
const defaults = (stored) => ({
  ...stored,
  stages: Array.isArray(stored?.stages) && stored.stages.length ? stored.stages : defaultStages(),
});

export default function HeroJourney() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="hero_journey" loading={loading} error={error} onRetry={reload} />;

  const stages = data.stages;
  const a = analyzeJourney(data);
  const acts = actsFor(stages);
  const steps = acts.map((act) => ({ key: act.key, label: act.label.split(":")[0], done: act.stages.every(({ stage }) => has(stage?.text)) }));
  const current = picked || steps.find((s) => !s.done)?.key || steps[0].key;
  const setText = (i, text) => update((d) => ({ ...d, stages: d.stages.map((s, j) => (j === i ? { ...s, text } : s)) }));

  function applySuggestion(s) {
    const wanted = String(s.action?.payload?.stage || "").trim().toLowerCase();
    const text = String(s.action?.payload?.text || "").trim();
    const index = stages.findIndex((st) => String(st?.label || "").trim().toLowerCase() === wanted);
    if (s.action?.type !== "add_to_stage" || index < 0 || !text) return false;
    update((d) => ({ ...d, stages: d.stages.map((st, j) => (j === index ? { ...st, text: appendText(st.text, text) } : st)) }));
    return true;
  }

  return (
    <FrameworkFrame
      tool="hero_journey"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`hero-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-5 p-4 md:p-5">
        <AnswerCard
          label="Story arc"
          value={`${a.filledCount} of ${a.total}`}
          unit="stages"
          sub={a.nextGap ? `Next: ${a.nextGap.label || `stage ${stages.indexOf(a.nextGap) + 1}`}` : "Every stage is written."}
        >
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
            <div className="h-full rounded-full bg-glow-1" style={{ width: `${a.pct}%` }} />
          </div>
        </AnswerCard>

        {acts.map((act) =>
          act.stages.length ? (
            <section key={act.key} id={`hero-${act.key}`} aria-labelledby={`hero-h-${act.key}`} className="scroll-mt-4">
              <h2 id={`hero-h-${act.key}`} className="mb-2 text-[15px] font-bold text-ink">{act.label}</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {act.stages.map(({ stage, index }) => (
                  <BeatField
                    key={stage?.id || index}
                    letter={String(index + 1)}
                    label={stage?.label || `Stage ${index + 1}`}
                    hint={stage?.prompt}
                    value={stage?.text}
                    onChange={(v) => setText(index, v)}
                  />
                ))}
              </div>
            </section>
          ) : null
        )}

        <StoryPreview label="Your story" text={joinFilled(stages.map((s) => s?.text), "\n\n")} empty="Your story builds here as you write each stage." />
      </div>
    </FrameworkFrame>
  );
}
