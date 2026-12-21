import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { notes } from "../lib/text";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card } from "../components/ui";
import { AnswerCard, StringList } from "../components/blocks";
import { analyzeEmpathy, withDefaults } from "./empathyMap/model";

const AREAS = ["says", "thinks", "does", "feels", "pains", "gains"];
const COACH_ACTIONS = [
  { type: "add_note", label: "Add to the map", payload: '{"area": "says, thinks, does, feels, pains or gains", "text": "the note"}' },
];

const QUADRANT_META = {
  says: { label: "Says", prompt: "Words they use, in quotes if you heard them.", placeholder: "e.g. \"I just need the numbers to match\"" },
  thinks: { label: "Thinks", prompt: "What's on their mind that they might not say.", placeholder: "e.g. Worried the CEO will lose trust" },
  does: { label: "Does", prompt: "What you've seen them do.", placeholder: "e.g. Exports data from four tools" },
  feels: { label: "Feels", prompt: "How they feel about it.", placeholder: "e.g. Anxious before board meetings" },
};

const SECTION_IDS = { who: "em-who", quadrants: "em-quadrants", pg: "em-pg" };
const list = (v) => (Array.isArray(v) ? v : []);
const field = "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function Area({ name, meta, items, onChange, className = "" }) {
  const headingId = `em-${name}`;
  return (
    <section aria-labelledby={headingId} className={`${card} flex min-w-0 flex-col gap-2 p-4 ${className}`}>
      <div>
        <h3 id={headingId} className="text-[15px] font-bold text-ink">{meta.label}</h3>
        <p className="text-[13px] text-ink-3">{meta.prompt}</p>
      </div>
      <StringList label={meta.label} items={items} onChange={onChange} placeholder={meta.placeholder} />
    </section>
  );
}

export default function EmpathyMap() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="empathy_map" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeEmpathy(data);
  const steps = [
    { key: "who", label: "Who", done: String(data.personaName ?? "").trim() !== "" },
    { key: "quadrants", label: "Four quadrants", done: a.filledQuadrants === 4 },
    { key: "pg", label: "Pains and gains", done: a.pains > 0 && a.gains > 0 },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || "who";
  const setArea = (key) => (items) => update((d) => ({ ...d, [key]: items }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_note") return false;
    const p = s.action.payload || {};
    const text = String(p.text ?? "").trim();
    if (!AREAS.includes(p.area) || !text) return false;
    update((d) => ({ ...d, [p.area]: [...notes(d[p.area]), text] }));
    return true;
  }

  return (
    <FrameworkFrame
      tool="empathy_map"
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
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <AnswerCard label="Empathy score" value={a.empathyScore} unit="/ 100" sub={a.insight} />
          <section id={SECTION_IDS.who} className={`${card} scroll-mt-24 p-4`}>
            <h2 id="em-who-h" className="text-[15px] font-bold text-ink">Who is this about?</h2>
            <p className="mb-2 text-[13px] text-ink-3">One real person or a tight group, not "our users".</p>
            <input
              aria-label="Who is this about?"
              value={String(data.personaName ?? "")}
              placeholder="e.g. Priya, first finance hire at a Series A startup"
              onChange={(e) => update((d) => ({ ...d, personaName: e.target.value }))}
              className={field}
            />
          </section>
        </div>

        <div id={SECTION_IDS.quadrants} className="grid scroll-mt-24 gap-3 md:grid-cols-2">
          {Object.entries(QUADRANT_META).map(([key, meta]) => (
            <Area key={key} name={key} meta={meta} items={notes(data[key])} onChange={setArea(key)} />
          ))}
        </div>

        <div id={SECTION_IDS.pg} className="grid scroll-mt-24 gap-3 md:grid-cols-2">
          <Area name="pains" meta={{ label: "Pains", prompt: "Frustrations, fears and obstacles.", placeholder: "e.g. Month-end takes six days" }} items={notes(data.pains)} onChange={setArea("pains")} className="border-flag-tint" />
          <Area name="gains" meta={{ label: "Gains", prompt: "What success looks like to them.", placeholder: "e.g. Close the books in two days" }} items={notes(data.gains)} onChange={setArea("gains")} className="border-success-tint" />
        </div>
      </div>
    </FrameworkFrame>
  );
}
