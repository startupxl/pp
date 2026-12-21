import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, BeatField, Stat, StoryPreview } from "../components/blocks";
import { appendText, has } from "../lib/text";
import { STEPS, analyzeStar, storyText } from "./starFramework/model";

const KEYS = STEPS.map((s) => s.key);
const COACH_ACTIONS = [
  { type: "add_to_beat", label: "Add to this part", payload: `{"beat": one of ${JSON.stringify(KEYS)}, "text": "what to add"}` },
];
const defaults = (stored) => ({ situation: "", task: "", action: "", result: "", ...stored });

export default function StarFramework() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="star_framework" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeStar(data);
  const steps = STEPS.map((s) => ({ key: s.key, label: s.label, done: has(data[s.key]) }));
  const current = picked || steps.find((s) => !s.done)?.key || steps[0].key;
  const set = (key, value) => update((d) => ({ ...d, [key]: value }));

  function applySuggestion(s) {
    const beat = s.action?.payload?.beat;
    const text = String(s.action?.payload?.text || "").trim();
    if (s.action?.type !== "add_to_beat" || !KEYS.includes(beat) || !text) return false;
    update((d) => ({ ...d, [beat]: appendText(d[beat], text) }));
    return true;
  }

  return (
    <FrameworkFrame
      tool="star_framework"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`star-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr]">
          <AnswerCard
            label="Impact score"
            value={a.hasContent ? a.impactScore : "—"}
            unit={a.hasContent ? "/ 100" : undefined}
            sub={a.hasContent ? `Grade ${a.grade}. ${a.summary}` : a.summary}
          />
          {a.hasContent && (
            <>
              <Stat label="Numbers in the result" value={a.quantified.length} sub="Each one makes the impact concrete." />
              <Stat label="Strong verbs" value={a.verbsUsed.length} sub={a.verbsUsed.length ? a.verbsUsed.join(", ") : "Try led, built, cut."} />
            </>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {STEPS.map((s) => (
            <div key={s.key} id={`star-${s.key}`} className="scroll-mt-4">
              <BeatField letter={s.letter} label={s.label} hint={s.hint} rows={5} value={data[s.key]} onChange={(v) => set(s.key, v)} />
            </div>
          ))}
        </div>

        <StoryPreview label="Your story" text={storyText(data)} empty="Your story builds here as you write each part." />
      </div>
    </FrameworkFrame>
  );
}
