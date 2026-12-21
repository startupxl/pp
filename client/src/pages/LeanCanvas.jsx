import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";

// The nine boxes, in the order to fill them. `area` places each box on the
// 10-column canvas at wide sizes; narrower screens stack them in fill order.
const BOXES = [
  { key: "customerSegments", label: "Customer segments", q: "Who has the problem. Your first users.", area: "lg:col-[9/11] lg:row-[1/3]",
    extra: { key: "earlyAdopters", label: "Early adopters", placeholder: "The first people who'll say yes" } },
  { key: "problem", label: "Problem", q: "Top 3 problems your customers have", area: "lg:col-[1/3] lg:row-[1/3]",
    extra: { key: "existingAlternatives", label: "Existing alternatives", placeholder: "What they do about it today" } },
  { key: "uniqueValueProp", label: "Unique value", q: "One sentence: why you, and why now", area: "lg:col-[5/7] lg:row-[1/3]", highlight: true,
    extra: { key: "highLevelConcept", label: "High-level concept", placeholder: "X for Y, e.g. “Uber for meal kits”" } },
  { key: "solution", label: "Solution", q: "The simplest fix for each problem", area: "lg:col-[3/5] lg:row-[1]" },
  { key: "channels", label: "Channels", q: "How customers find you", area: "lg:col-[7/9] lg:row-[2]" },
  { key: "revenueStreams", label: "Revenue streams", q: "How you make money", area: "lg:col-[6/11] lg:row-[3]" },
  { key: "costStructure", label: "Cost structure", q: "What you'll spend money on", area: "lg:col-[1/6] lg:row-[3]" },
  { key: "keyMetrics", label: "Key metrics", q: "The numbers that show it's working", area: "lg:col-[3/5] lg:row-[2]" },
  { key: "unfairAdvantage", label: "Unfair advantage", q: "What can't easily be copied", area: "lg:col-[7/9] lg:row-[1]" },
];
const BOX_KEYS = new Set(BOXES.map((b) => b.key));

const STEPS = [
  { key: "customer", label: "Customer and problem", boxes: ["customerSegments", "problem"] },
  { key: "offer", label: "Your offer", boxes: ["uniqueValueProp", "solution", "channels"] },
  { key: "money", label: "The money", boxes: ["revenueStreams", "costStructure"] },
  { key: "risk", label: "Find the riskiest part", boxes: [] },
];

const DOT = {
  empty: { label: "Empty", className: "bg-line-2" },
  draft: { label: "Draft", className: "bg-[#f79009]" },
  strong: { label: "Strong", className: "bg-success" },
};
const METER = { empty: "bg-line", draft: "bg-glow-1", strong: "bg-accent" };

const text = (v) => (typeof v === "string" ? v : v == null ? "" : String(v));

/** How far along a box is: "empty", "draft" (under 40 characters) or "strong". */
export function boxStatus(value) {
  const t = text(value).trim();
  if (!t) return "empty";
  return t.length < 40 ? "draft" : "strong";
}

const COACH_ACTIONS = [{ type: "set_box", label: "Use this", payload: `{"key": one of ${JSON.stringify(BOXES.map((b) => b.key))}, "text": "the text to add"}` }];

function Box({ box, order, value, extraValue, onChange, onExtraChange }) {
  const status = boxStatus(value);
  const headingId = `lc-${box.key}-h`;
  return (
    <section
      aria-labelledby={headingId}
      className={`flex min-h-[150px] flex-col gap-1.5 rounded-xl border p-3 text-[13px] focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-accent-tint)] ${box.area} ${
        box.highlight ? "border-glow-1 bg-gradient-to-b from-[#f5f7ff] to-bg" : "border-line bg-bg"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="mono grid h-5 w-5 flex-none place-items-center rounded-full border border-line-2 bg-bg-soft text-[11px] font-medium text-ink-3" aria-label={`Fill ${order}`}>
          {order}
        </span>
        <h3 id={headingId} className="text-[13px] font-bold text-ink">{box.label}</h3>
        <span className="ml-auto flex items-center gap-1.5" title={DOT[status].label}>
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${DOT[status].className}`} />
          <span className="sr-only">{DOT[status].label}</span>
        </span>
      </div>
      <p className="text-xs text-ink-3">{box.q}</p>
      <textarea
        id={`lc-${box.key}`}
        aria-label={box.label}
        value={text(value)}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Click to add"
        rows={3}
        className="min-h-[64px] flex-1 resize-none rounded-lg border border-transparent bg-transparent p-1 text-[13px] leading-relaxed text-ink outline-none placeholder:text-ink-3 hover:border-line focus:border-transparent"
      />
      {box.extra && (
        <label className="border-t border-dashed border-line pt-1.5 text-xs text-ink-3">
          {box.extra.label}
          <input
            aria-label={box.extra.label}
            value={text(extraValue)}
            onChange={(e) => onExtraChange(e.target.value)}
            placeholder={box.extra.placeholder}
            className="mt-0.5 block w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-[13px] text-ink outline-none placeholder:text-ink-3 hover:border-line focus:border-accent"
          />
        </label>
      )}
    </section>
  );
}

export default function LeanCanvas() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [pickedStep, setPickedStep] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="lean_canvas" loading={loading} error={error} onRetry={reload} />;

  const set = (key) => (value) => update((d) => ({ ...d, [key]: value }));
  const statuses = BOXES.map((b) => boxStatus(data[b.key]));
  const filled = statuses.filter((s) => s !== "empty").length;
  const steps = STEPS.map((s) => ({
    key: s.key,
    label: s.label,
    done: s.key === "risk" ? Boolean(text(data.riskiestAssumption).trim()) : s.boxes.every((k) => boxStatus(data[k]) !== "empty"),
  }));
  const currentStep = pickedStep || steps.find((s) => !s.done)?.key || "risk";

  function goToStep(key) {
    setPickedStep(key);
    const step = STEPS.find((s) => s.key === key);
    const target = key === "risk" ? "lc-risk" : `lc-${step.boxes.find((k) => boxStatus(data[k]) === "empty") || step.boxes[0]}`;
    document.getElementById(target)?.focus();
  }

  function applySuggestion(s) {
    const { key, text: value } = s.action?.payload || {};
    if (s.action?.type !== "set_box" || !BOX_KEYS.has(key) || !text(value).trim()) return false;
    update((d) => {
      const current = text(d[key]).trim();
      return { ...d, [key]: current ? `${current}\n${value}` : value };
    });
    return true;
  }

  return (
    <FrameworkFrame
      tool="lean_canvas"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={currentStep}
      onStepChange={goToStep}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="p-4 md:p-5">
        <div className="mb-3.5 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="flex gap-1" aria-hidden="true">
              {statuses.map((s, i) => (
                <i key={BOXES[i].key} className={`h-2 w-[26px] rounded ${METER[s]}`} />
              ))}
            </div>
            <span className="text-[13px] text-ink-2">
              <b className="text-ink">{filled} of 9</b> boxes filled
            </span>
          </div>
          <label className="flex min-w-[260px] flex-1 items-center gap-2.5 rounded-[10px] border border-[#fedf89] bg-warn-tint px-3 py-2 text-[13px] text-[#7a2e0e] focus-within:border-warn lg:ml-auto lg:max-w-[520px]">
            <Icon name="flag" className="text-[20px] text-warn" />
            <b className="whitespace-nowrap">Riskiest assumption:</b>
            <input
              id="lc-risk"
              aria-label="Riskiest assumption"
              value={text(data.riskiestAssumption)}
              onChange={(e) => set("riskiestAssumption")(e.target.value)}
              placeholder="What must be true for this to work?"
              className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-[#7a2e0e] outline-none placeholder:text-[#b54708]/70"
            />
          </label>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-10 lg:grid-rows-[auto_auto_auto]">
          {BOXES.map((b, i) => (
            <Box
              key={b.key}
              box={b}
              order={i + 1}
              value={data[b.key]}
              extraValue={b.extra ? data[b.extra.key] : undefined}
              onChange={set(b.key)}
              onExtraChange={b.extra ? set(b.extra.key) : undefined}
            />
          ))}
        </div>
      </div>
    </FrameworkFrame>
  );
}
