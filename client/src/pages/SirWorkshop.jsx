import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, NumberField, Stat } from "../components/blocks";
import { card } from "../components/ui";
import { CHURN_LEVELS, analyzeSir, normalizeSir } from "./decisionSir/model";

const COACH_ACTIONS = [{ type: "set_recommendation", label: "Add to the recommendation", payload: '{"text": "the recommendation text"}' }];
const field = "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const str = (v) => (v === undefined || v === null ? "" : String(v));

function Part({ id, n, title, hint, active, children }) {
  return (
    <section id={`sir-${id}`} aria-labelledby={`sir-${id}-h`} className={`${card} flex flex-col gap-3 p-4 ${active ? "border-accent" : ""}`}>
      <div>
        <div className="flex items-baseline gap-2">
          <span className="mono text-[13px] text-ink-3">{n}</span>
          <h2 id={`sir-${id}-h`} className="text-[15px] font-semibold text-ink">{title}</h2>
        </div>
        <p className="text-[13px] text-ink-3">{hint}</p>
      </div>
      {children}
    </section>
  );
}

export default function SirWorkshop() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: normalizeSir });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="decision_sir" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeSir(data);
  const set = (key, v) => update((d) => ({ ...d, [key]: v }));
  const steps = [
    { key: "situation", label: "Situation", done: Boolean(str(data.situation).trim()) },
    { key: "impact", label: "Impact", done: Boolean(str(data.impactNarrative).trim() || Number(data.financialRiskPerHour) > 0 || Number(data.opexWasteMonthly) > 0) },
    { key: "recommendation", label: "Recommendation", done: Boolean(str(data.recommendation).trim()) },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || "recommendation";
  const months = a.monthsToValue;

  function applySuggestion(s) {
    const t = String(s.action?.payload?.text || "").trim();
    if (s.action?.type !== "set_recommendation" || !t) return false;
    const cur = str(data.recommendation).trim();
    set("recommendation", cur ? `${cur}\n${t}` : t);
    return true;
  }

  return (
    <FrameworkFrame
      tool="decision_sir"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`sir-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr]">
          <AnswerCard label="Your recommendation" className="sm:col-span-2 xl:col-span-1">
            <p className="text-lg font-semibold leading-snug">{str(data.recommendation).trim() || "Fill in the situation and impact, then write one clear recommendation."}</p>
            {months > 0 && <p className="mt-1 text-xs text-line-2"><b className="mono text-white">{months}</b> {months === 1 ? "month" : "months"} to value</p>}
          </AnswerCard>
          <Stat
            label="Cost of waiting"
            value={Number(data.opexWasteMonthly) > 0 ? `$${Number(data.opexWasteMonthly).toLocaleString("en-US")} a month` : "—"}
            sub={Number(data.financialRiskPerHour) > 0 ? `plus $${Number(data.financialRiskPerHour).toLocaleString("en-US")} for every hour it fails` : "from the figures you enter under Impact"}
          />
          <Stat label="Confidence" value={`${a.confidence} of 100`} sub={`Risk: ${a.riskFactor.toLowerCase()}`} />
        </div>

        <p className="rounded-[10px] bg-bg-soft px-3 py-2 text-sm text-ink-2">{a.summary}</p>

        <div className="grid gap-4 xl:grid-cols-3">
          <Part id="situation" n="1" title="Situation" hint="The facts everyone agrees on, without opinions." active={current === "situation"}>
            <textarea aria-label="The situation" value={str(data.situation)} onChange={(e) => set("situation", e.target.value)} onFocus={() => setPicked("situation")} rows={3} placeholder="e.g. The order system fails about twice a month, for 3 hours each time." className={`${field} resize-y`} />
            <ol className="flex flex-col gap-2">
              {data.situationPoints.map((p, i) => (
                <li key={i}>
                  <input aria-label={`Key fact ${i + 1}`} value={str(p)} onChange={(e) => set("situationPoints", data.situationPoints.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`Key fact ${i + 1}`} className={field} />
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => set("situationPoints", [...data.situationPoints, ""])} className="inline-flex items-center gap-1.5 self-start rounded-[10px] px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-tint">
              <Icon name="add" className="text-[18px]" /> Add a fact
            </button>
          </Part>

          <Part id="impact" n="2" title="Impact" hint="What it costs, in money or time, and how you worked it out." active={current === "impact"}>
            <label className="flex flex-col gap-1 text-xs text-ink-3">Money at risk per hour of failure<NumberField label="Money at risk per hour" prefix="$" keepString value={str(data.financialRiskPerHour)} onChange={(v) => set("financialRiskPerHour", v)} /></label>
            <label className="flex flex-col gap-1 text-xs text-ink-3">Wasted running costs a month<NumberField label="Wasted running costs a month" prefix="$" keepString value={str(data.opexWasteMonthly)} onChange={(v) => set("opexWasteMonthly", v)} /></label>
            <div className="flex flex-col gap-1 text-xs text-ink-3">
              Customer churn risk
              <div role="radiogroup" aria-label="Customer churn risk" className="flex gap-1.5">
                {CHURN_LEVELS.map((l) => (
                  <button key={l} type="button" role="radio" aria-checked={data.churnRisk === l} onClick={() => set("churnRisk", l)} className={`rounded-full border px-3 py-1 text-sm ${data.churnRisk === l ? "border-accent bg-accent-tint font-semibold text-accent" : "border-line-2 text-ink-2"}`}>{l}</button>
                ))}
              </div>
            </div>
            <textarea aria-label="What the impact means" value={str(data.impactNarrative)} onChange={(e) => set("impactNarrative", e.target.value)} onFocus={() => setPicked("impact")} rows={3} placeholder="e.g. Each outage stops 40 depots taking orders." className={`${field} resize-y`} />
          </Part>

          <Part id="recommendation" n="3" title="Recommendation" hint="One clear choice, with phased next steps." active={current === "recommendation"}>
            <textarea aria-label="What you recommend" value={str(data.recommendation)} onChange={(e) => set("recommendation", e.target.value)} onFocus={() => setPicked("recommendation")} rows={3} placeholder="e.g. Move to a hosted platform in two phases, busiest depots first." className={`${field} resize-y`} />
            <ol className="flex flex-col gap-2">
              {data.steps.map((s, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="w-16 flex-none text-xs text-ink-3">{s?.phase || `Phase ${i + 1}`}</span>
                  <input aria-label={`Next step, ${s?.phase || `phase ${i + 1}`}`} value={str(s?.label)} onChange={(e) => set("steps", data.steps.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="What happens" className={field} />
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => set("steps", [...data.steps, { label: "", phase: `Phase ${data.steps.length + 1}` }])} className="inline-flex items-center gap-1.5 self-start rounded-[10px] px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-tint">
              <Icon name="add" className="text-[18px]" /> Add a step
            </button>
            <label className="flex flex-col gap-1 text-xs text-ink-3">Months until it pays off<NumberField label="Months to value" keepString value={str(data.timeToValueMonths)} onChange={(v) => set("timeToValueMonths", v)} /></label>
          </Part>
        </div>
      </div>
    </FrameworkFrame>
  );
}
