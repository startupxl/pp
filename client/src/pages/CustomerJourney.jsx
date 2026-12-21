import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { notes } from "../lib/text";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card } from "../components/ui";
import { AnswerCard, Bar, LineField, ProgressField, StringList } from "../components/blocks";
import { num } from "../lib/num";
import { analyzeJourney, frictionLevel, withDefaults } from "./customerJourney/model";

const COACH_ACTIONS = [
  { type: "add_to_stage", label: "Add to this stage", payload: '{"stage": "stage name", "kind": "action or touchpoint", "text": "what to add"}' },
];

const KIND_KEY = { action: "actions", touchpoint: "touchpoints" };
const LEVEL_TONE = { High: "flag", Medium: "warn", Low: "success" };
const list = (v) => (Array.isArray(v) ? v : []);
const stageName = (st, i) => String(st?.name ?? "").trim() || `Stage ${i + 1}`;
const textarea =
  "w-full min-w-0 resize-y rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none [field-sizing:content] min-h-[4.5rem]";

function StageColumn({ stage, index, onSet }) {
  const name = stageName(stage, index);
  return (
    <section aria-label={name} className={`${card} flex min-w-0 flex-col gap-3 p-4 md:w-[290px] md:flex-none`}>
      <div>
        <h3 className="text-[15px] font-bold text-ink">{name}</h3>
        <LineField label={`Subtitle, ${name}`} value={String(stage?.subtitle ?? "")} placeholder="What's happening here" onChange={(subtitle) => onSet({ subtitle })} className="mt-1 w-full" />
      </div>
      <div>
        <h4 className="mb-1 text-[13px] font-semibold text-ink-2">What they do</h4>
        <StringList label={`Actions, ${name}`} items={notes(stage?.actions)} onChange={(actions) => onSet({ actions })} placeholder="e.g. Reads reviews" />
      </div>
      <label className="block">
        <span className="mb-1 block text-[13px] font-semibold text-ink-2">Thinking and feeling</span>
        <textarea
          aria-label={`Thinking and feeling, ${name}`}
          value={String(stage?.feelings ?? "")}
          placeholder="e.g. Unsure which plan fits"
          onChange={(e) => onSet({ feelings: e.target.value })}
          className={textarea}
        />
      </label>
      <div>
        <h4 className="mb-1 text-[13px] font-semibold text-ink-2">Touchpoints</h4>
        <StringList label={`Touchpoints, ${name}`} items={notes(stage?.touchpoints)} onChange={(touchpoints) => onSet({ touchpoints })} placeholder="e.g. Checkout" />
      </div>
      <div>
        <span className="mb-1 block text-[13px] font-semibold text-ink-2">Friction: {frictionLevel(stage?.friction).toLowerCase()}</span>
        <ProgressField label={`Friction, ${name}`} value={stage?.friction} step={5} onChange={(friction) => onSet({ friction })} />
      </div>
    </section>
  );
}

export default function CustomerJourney() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="customer_journey" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeJourney(data);
  const stages = list(data.stages);
  const setStage = (i, patch) => update((d) => ({ ...d, stages: list(d.stages).map((st, j) => (j === i ? { ...st, ...patch } : st)) }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_to_stage") return false;
    const p = s.action.payload || {};
    const key = typeof p.kind === "string" && Object.hasOwn(KIND_KEY, p.kind) ? KIND_KEY[p.kind] : null;
    const text = String(p.text ?? "").trim();
    const want = String(p.stage ?? "").trim().toLowerCase();
    const index = stages.findIndex((st) => String(st?.name ?? "").trim().toLowerCase() === want);
    if (!key || !text || !want || index < 0) return false;
    update((d) => ({ ...d, stages: list(d.stages).map((st, j) => (j === index ? { ...st, [key]: [...notes(st?.[key]), text] } : st)) }));
    return true;
  }

  const risky = a.riskiestStage;

  return (
    <FrameworkFrame
      tool="customer_journey"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <AnswerCard
            label="Journey health"
            value={a.journeyHealth}
            unit="/ 100"
            sub={risky ? `Most friction: ${stageName(risky, stages.indexOf(risky))} (${Math.round(num(risky.friction))}%).` : "Add stages to see where customers struggle."}
          />
          <section className={`${card} p-4`} aria-labelledby="cj-strip">
            <h2 id="cj-strip" className="mb-2 text-[15px] font-bold text-ink">Friction by stage</h2>
            <ul aria-label="Friction by stage" className="flex flex-col gap-2">
              {stages.map((st, i) => {
                const level = frictionLevel(st?.friction);
                return (
                  <li key={i} className="grid grid-cols-[minmax(0,110px)_minmax(0,1fr)_minmax(0,110px)] items-center gap-3 text-sm">
                    <span className="truncate text-ink">{stageName(st, i)}</span>
                    <Bar value={num(st?.friction)} tone={LEVEL_TONE[level]} />
                    <span className="text-[13px] text-ink-2">{level} friction</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="relative flex flex-col gap-3 md:flex-row md:overflow-x-auto md:pb-2">
          {stages.map((st, i) => (
            <StageColumn key={i} stage={st} index={i} onSet={(patch) => setStage(i, patch)} />
          ))}
        </div>
      </div>
    </FrameworkFrame>
  );
}
