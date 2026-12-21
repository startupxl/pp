import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, NumberField, Stat } from "../components/blocks";
import { card } from "../components/ui";
import { analyzeScorecard, sampleScorecard } from "./balancedScorecard/model";

const defaults = (stored) => ({ ...sampleScorecard(), ...stored });
const QUESTION = {
  financial: "How do we look to owners and investors?",
  customer: "How do customers see us?",
  internal_process: "What must we excel at inside?",
  learning_growth: "How do we keep improving?",
};

export default function BalancedScorecard() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="balanced_scorecard" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeScorecard(data);
  const setKpi = (pi, ki, patch) =>
    update((d) => ({ ...d, perspectives: d.perspectives.map((p, i) => (i !== pi ? p : { ...p, kpis: p.kpis.map((k, j) => (j === ki ? { ...k, ...patch } : k)) })) }));

  return (
    <FrameworkFrame tool="balanced_scorecard" title={title} saveState={saveState} onRename={rename} onRetry={retry} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
          <AnswerCard label="On target" value={`${a.onTarget} of ${a.measured} KPIs`} sub={a.measured === 0 ? "Set a target on each KPI to see how you're doing." : a.measured < a.total ? `${a.total - a.measured} more need a target.` : "Every KPI has a target."} className="sm:col-span-2 xl:col-span-1" />
          <Stat label="Overall" value={a.overall === null ? "—" : `${Math.round(a.overall)}%`} sub="average progress to target" />
          <Stat label="Weakest area" value={a.weakest?.name || "—"} sub={a.weakest ? `${Math.round(a.weakest.avg)}% of target, ${a.weakest.status.label.toLowerCase()}` : ""} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {a.perspectives.map((p, pi) => (
            <section key={pi} aria-label={p.name} className={`${card} p-4`}>
              <div className="mb-1 flex items-center gap-2">
                <Icon name={p.icon || "flag"} className="text-[20px] text-accent" />
                <h2 className="flex-1 text-[15px] font-semibold text-ink">{p.name}</h2>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${p.status ? p.status.tone : "bg-bg-soft text-ink-3"}`}>{p.status ? p.status.label : "No targets yet"}</span>
              </div>
              {QUESTION[p.id] && <p className="mb-3 text-[13px] text-ink-3">{QUESTION[p.id]}</p>}
              <ul className="flex flex-col gap-3">
                {p.kpis.map((k, ki) => {
                  const noTarget = !(Number(k.target) > 0) && !(Number(k.target) < 0);
                  const bar = Math.min(100, k.achievement);
                  return (
                    <li key={ki} className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="min-w-0 flex-[1_1_140px] text-sm font-medium text-ink">
                          {k.label}
                          {k.lowerIsBetter && <span className="ml-1 text-xs font-normal text-ink-3">(lower is better)</span>}
                        </span>
                        <NumberField label={`Current, ${k.label}`} value={k.current ?? ""} suffix={k.unit} onChange={(v) => setKpi(pi, ki, { current: v })} className="w-[96px]" />
                        <span className="text-xs text-ink-3">of</span>
                        <NumberField label={`Target, ${k.label}`} value={k.target ?? ""} suffix={k.unit} onChange={(v) => setKpi(pi, ki, { target: v })} className="w-[96px]" />
                      </div>
                      {noTarget ? (
                        <p className="text-xs text-ink-3">Set a target to track progress.</p>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-bg-soft" aria-hidden="true">
                            <span className={`block h-full rounded-full ${k.achievement >= 100 ? "bg-success" : k.achievement >= 70 ? "bg-warn" : "bg-flag"}`} style={{ width: `${bar}%` }} />
                          </span>
                          <span className={`mono w-10 text-right text-xs ${k.achievement >= 100 ? "text-success-ink" : "text-ink-2"}`}>{Math.round(k.achievement)}%</span>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </FrameworkFrame>
  );
}
