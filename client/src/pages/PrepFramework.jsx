import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, BeatField, StoryPreview } from "../components/blocks";
import { appendText, has } from "../lib/text";
import { STEPS, analyzePrep, shortVersion } from "./prepFramework/model";

const KEYS = STEPS.map((s) => s.key);
const COACH_ACTIONS = [
  { type: "add_to_beat", label: "Add to this part", payload: `{"beat": one of ${JSON.stringify(KEYS)}, "text": "what to add"}` },
];
const defaults = (stored) => ({ point: "", reason: "", example: "", reinforcePoint: "", ...stored });

export default function PrepFramework() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="prep_framework" loading={loading} error={error} onRetry={reload} />;

  const a = analyzePrep(data);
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
      tool="prep_framework"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`prep-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Credibility"
          value={a.hasContent ? a.credibility : "—"}
          unit={a.hasContent ? "%" : undefined}
          sub={a.summary}
        />

        <div className="flex flex-col gap-3">
          {STEPS.map((s) => (
            <div key={s.key} id={`prep-${s.key}`} className="scroll-mt-4">
              <BeatField letter={s.letter} label={s.label} hint={s.hint} rows={s.rows} value={data[s.key]} onChange={(v) => set(s.key, v)} />
            </div>
          ))}
        </div>

        <StoryPreview label="Short version" text={shortVersion(data)} empty="Your short version builds here as you write each part." />
      </div>
    </FrameworkFrame>
  );
}
