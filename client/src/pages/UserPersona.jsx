import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card } from "../components/ui";
import { AnswerCard, Bar, EmptyHint, ItemList, StringList } from "../components/blocks";
import { has, notes } from "../lib/text";
import { analyzePersona, missingParts, withDefaults } from "./userPersona/model";

const COACH_ACTIONS = [
  { type: "add_pain", label: "Add as a pain point", payload: '{"text": "the pain point"}' },
  { type: "add_motivation", label: "Add as a motivation", payload: '{"title": "short name", "description": "why it matters to them"}' },
];

const MOTIVATION_FIELDS = [
  { key: "title", label: "Motivation", type: "text", placeholder: "e.g. More time with patients" },
  { key: "description", label: "Why it matters", type: "textarea", placeholder: "In their words if you can", width: "min-w-0 basis-full" },
];
const DAY_FIELDS = [
  { key: "time", label: "Time", type: "text", placeholder: "8:00", width: "w-24 flex-none" },
  { key: "activity", label: "What happens", type: "text", placeholder: "e.g. Checks overnight cancellations" },
];

const SECTION_IDS = { profile: "up-profile", motivations: "up-motivations", day: "up-day", pains: "up-pains" };
const list = (v) => (Array.isArray(v) ? v : []);
const input = "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function TextField({ label, value, onChange, placeholder, multiline }) {
  const Tag = multiline ? "textarea" : "input";
  return (
    <label className="block">
      <span className="mb-1 block text-[13px] font-semibold text-ink-2">{label}</span>
      <Tag
        aria-label={label}
        value={String(value ?? "")}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${input} ${multiline ? "min-h-[4.5rem] resize-y [field-sizing:content]" : ""}`}
      />
    </label>
  );
}

export default function UserPersona() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="user_persona" loading={loading} error={error} onRetry={reload} />;

  const a = analyzePersona(data);
  const missing = missingParts(data);
  const steps = [
    { key: "profile", label: "Profile", done: has(data.name) && has(data.role) && has(data.keyConcern) },
    { key: "motivations", label: "Motivations", done: list(data.motivations).length > 0 },
    { key: "day", label: "Day in the life", done: list(data.dayInLife).length > 0 },
    { key: "pains", label: "Pain points", done: list(data.painPoints).length > 0 },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || "profile";
  const set = (key) => (value) => update((d) => ({ ...d, [key]: value }));

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type === "add_pain") {
      const text = String(p.text ?? "").trim();
      if (!text) return false;
      update((d) => ({ ...d, painPoints: [...notes(d.painPoints), text] }));
      return true;
    }
    if (s.action?.type === "add_motivation") {
      const t = String(p.title ?? "").trim();
      if (!t) return false;
      update((d) => ({ ...d, motivations: [...list(d.motivations), { id: `m${Date.now()}`, title: t, description: String(p.description ?? "").trim() }] }));
      return true;
    }
    return false;
  }

  return (
    <FrameworkFrame
      tool="user_persona"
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
      <div className="grid items-start gap-4 p-4 md:p-5 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <AnswerCard
            label="Persona complete"
            value={`${a.completeness}%`}
            sub={missing.length ? `Still missing: ${missing.join(", ")}.` : "Ready to share."}
          >
            <Bar value={a.completeness} tone="glow" className="mt-2" />
          </AnswerCard>
          <section id={SECTION_IDS.profile} className={`${card} flex scroll-mt-24 flex-col gap-3 p-4`} aria-labelledby="up-profile-h">
            <h2 id="up-profile-h" className="text-[15px] font-bold text-ink">Profile</h2>
            <TextField label="Name" value={data.name} onChange={set("name")} placeholder="e.g. Maya Fernandes" />
            <TextField label="Role" value={data.role} onChange={set("role")} placeholder="e.g. Owner, two-room physio clinic" />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Age range" value={data.ageRange} onChange={set("ageRange")} placeholder="e.g. 35–44" />
              <TextField label="Location" value={data.location} onChange={set("location")} placeholder="e.g. Pune, India" />
            </div>
            <TextField label="Key concern" value={data.keyConcern} onChange={set("keyConcern")} placeholder="One sentence they'd recognise" multiline />
            <TextField label="Quote" value={data.quote} onChange={set("quote")} placeholder="Something a real customer said" multiline />
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <section id={SECTION_IDS.motivations} className={`${card} scroll-mt-24 p-4`} aria-labelledby="up-mot-h">
            <h2 id="up-mot-h" className="mb-2 text-[15px] font-bold text-ink">Motivations</h2>
            <ItemList label="Motivations" itemLabel="motivation" items={list(data.motivations)} onChange={set("motivations")} fields={MOTIVATION_FIELDS} nameKey="title" idPrefix="m" addLabel="Add motivation" empty="What do they want to achieve?" />
          </section>
          <section id={SECTION_IDS.day} className={`${card} scroll-mt-24 p-4`} aria-labelledby="up-day-h">
            <h2 id="up-day-h" className="mb-2 text-[15px] font-bold text-ink">A day in the life</h2>
            <ItemList label="A day in the life" itemLabel="moment" items={list(data.dayInLife)} onChange={set("dayInLife")} fields={DAY_FIELDS} nameKey="time" idPrefix="d" addLabel="Add a moment" empty="Walk through a normal day, hour by hour." />
          </section>
          <section id={SECTION_IDS.pains} className={`${card} scroll-mt-24 p-4`} aria-labelledby="up-pains-h">
            <h2 id="up-pains-h" className="text-[15px] font-bold text-ink">Pain points</h2>
            <p className="mb-2 text-[13px] text-ink-3">Specific moments, not general moods.</p>
            <StringList label="Pain points" items={notes(data.painPoints)} onChange={set("painPoints")} placeholder="e.g. No time to chase no-shows" />
          </section>
          <section className={`${card} p-4`} aria-labelledby="up-win-h">
            <h2 id="up-win-h" className="mb-2 text-[15px] font-bold text-ink">How to win them</h2>
            {a.strategies.length === 0 ? (
              <EmptyHint>Add pain points to see an angle for each one.</EmptyHint>
            ) : (
              <ul aria-label="How to win them" className="flex flex-col divide-y divide-line">
                {a.strategies.map((s, i) => (
                  <li key={i} className="py-2">
                    <p className="text-sm font-semibold text-ink">{s.pain.trim() || `Pain point ${i + 1}`}</p>
                    <p className="text-[13px] text-ink-2">{s.angle}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
