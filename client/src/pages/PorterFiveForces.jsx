import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard } from "../components/blocks";
import { card } from "../components/ui";
import { FORCE_INFO, analyzeForces, intensityLabel, nameOf, sampleForces } from "./porterFiveForces/model";

const COACH_ACTIONS = [{ type: "set_note", label: "Add to the note", payload: `{"force": one of ${JSON.stringify(Object.keys(FORCE_INFO))}, "text": "the note to add"}` }];
const defaults = (stored) => ({ ...stored, forces: Array.isArray(stored.forces) ? stored.forces : sampleForces() });
const TONE = { High: "bg-flag-tint text-flag", Medium: "bg-warn-tint text-warn", Low: "bg-success-tint text-success-ink" };
const AREA = { newEntrants: "md:[grid-area:top]", suppliers: "md:[grid-area:left]", rivalry: "md:[grid-area:mid]", buyers: "md:[grid-area:right]", substitutes: "md:[grid-area:bottom]" };

function ForceCard({ force, onChange, centre }) {
  const name = nameOf(force);
  const level = intensityLabel(force.intensity);
  const v = Number(force.intensity) || 0;
  return (
    <section aria-label={name} className={`${card} flex flex-col gap-2 p-4 ${centre ? "border-ink shadow-[var(--shadow-lift)]" : ""}`}>
      <div className="flex items-start gap-2">
        <h2 className="flex-1 text-[15px] font-semibold text-ink">{name}</h2>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[level]}`}>{level}</span>
      </div>
      {FORCE_INFO[force.id] && <p className="text-[13px] text-ink-3">{FORCE_INFO[force.id].question}</p>}
      <div className="flex items-center gap-2">
        <span className="text-xs text-ink-3">Low</span>
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          aria-label={`Pressure, ${name}`}
          aria-valuetext={`${v} of 100, ${level}`}
          value={v}
          onChange={(e) => onChange({ intensity: Number(e.target.value) })}
          className="flex-1 accent-[var(--color-accent)]"
        />
        <span className="text-xs text-ink-3">High</span>
        <span className="mono w-8 text-right text-sm text-ink">{v}</span>
      </div>
      <textarea
        aria-label={`Evidence, ${name}`}
        value={force.note || ""}
        onChange={(e) => onChange({ note: e.target.value })}
        rows={2}
        placeholder="Why this score? e.g. five national grocers, all discounting"
        className="resize-y rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none"
      />
    </section>
  );
}

export default function PorterFiveForces() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="porter_five_forces" loading={loading} error={error} onRetry={reload} />;

  const forces = data.forces;
  const a = analyzeForces(data);
  const setAt = (i, patch) => update((d) => ({ ...d, forces: forces.map((f, j) => (j === i ? { ...f, ...patch } : f)) }));

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    const i = forces.findIndex((f) => f.id === p.force);
    const text = String(p.text || "").trim();
    if (s.action?.type !== "set_note" || i < 0 || !text) return false;
    const note = forces[i].note ? `${forces[i].note}\n${text}` : text;
    setAt(i, { note });
    return true;
  }

  return (
    <FrameworkFrame tool="porter_five_forces" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Industry attractiveness"
          value={forces.length ? a.verdict : "—"}
          sub={forces.length ? `Scores ${a.attractiveness} of 100. The strongest pressure is ${nameOf(a.strongest).toLowerCase()} at ${Number(a.strongest?.intensity) || 0}.` : "Score each force to see how attractive the industry is."}
        />
        <div className="grid gap-3 md:grid-cols-3 md:[grid-template-areas:'._top_.''left_mid_right''._bottom_.']">
          {forces.map((f, i) => (
            <div key={i} className={AREA[f.id] || ""}>
              <ForceCard force={f} centre={f.id === "rivalry"} onChange={(patch) => setAt(i, patch)} />
            </div>
          ))}
        </div>
      </div>
    </FrameworkFrame>
  );
}
