import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, BeatField } from "../components/blocks";
import { appendText, has } from "../lib/text";
import { STEPS, partsWritten, pitchMailto, storyText } from "./scqa/model";

const KEYS = STEPS.map((s) => s.key);
const COACH_ACTIONS = [
  { type: "add_to_part", label: "Add to this part", payload: `{"part": one of ${JSON.stringify(KEYS)}, "text": "what to add"}` },
];
const defaults = (stored) => ({ situation: "", complication: "", question: "", answer: "", ...stored });

export default function Scqa() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="scqa" loading={loading} error={error} onRetry={reload} />;

  const story = storyText(data);
  const written = partsWritten(data);
  const steps = STEPS.map((s) => ({ key: s.key, label: s.label, done: has(data[s.key]) }));
  const current = picked || steps.find((s) => !s.done)?.key || steps[0].key;

  function applySuggestion(s) {
    const part = s.action?.payload?.part;
    const text = String(s.action?.payload?.text || "").trim();
    if (s.action?.type !== "add_to_part" || !KEYS.includes(part) || !text) return false;
    update((d) => ({ ...d, [part]: appendText(d[part], text) }));
    return true;
  }

  const exportOptions = [
    { label: "Copy story", icon: "content_copy", onSelect: () => navigator.clipboard?.writeText(story).catch(() => {}) },
    { label: "Email as a pitch", icon: "mail", onSelect: () => { window.location.href = pitchMailto(title, data); } },
  ];

  return (
    <FrameworkFrame
      tool="scqa"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`scqa-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      exportOptions={exportOptions}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Your story" sub={`${written} of 4 parts written`}>
          <p className={`mt-1 whitespace-pre-line text-[15px] leading-relaxed ${story ? "text-white" : "text-line-2"}`}>
            {story || "Write the situation first. The story builds as you go."}
          </p>
        </AnswerCard>
        {STEPS.map((s) => (
          <div key={s.key} id={`scqa-${s.key}`} className="scroll-mt-4">
            <BeatField letter={s.letter} label={s.label} hint={s.hint} value={data[s.key]} onChange={(v) => update((d) => ({ ...d, [s.key]: v }))} />
          </div>
        ))}
      </div>
    </FrameworkFrame>
  );
}
