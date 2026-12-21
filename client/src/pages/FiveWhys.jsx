import { useId, useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard } from "../components/blocks";
import { btnGhost, btnSm, card } from "../components/ui";
import { appendText, has } from "../lib/text";
import { analyzeFiveWhys, deepestAnswer, withDefaults } from "./fiveWhys/model";

const COACH_ACTIONS = [
  { type: "add_why", label: "Add as the next why", payload: '{"text": "the next answer"}' },
  { type: "add_to_root_cause", label: "Add to root cause and fix", payload: '{"text": "what to add"}' },
];
const area = "w-full resize-y rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function WhyRow({ n, previous, value, onChange }) {
  const id = useId();
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="mono grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-tint text-sm font-bold text-accent">{n}</span>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-sm font-semibold text-ink">Why {n}</label>
        <p className="mb-1 text-[13px] text-ink-3">{previous ? `Why did "${previous}" happen?` : "Why did that happen?"}</p>
        <textarea id={id} rows={2} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={area} />
      </div>
    </li>
  );
}

export default function FiveWhys() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="five_whys" loading={loading} error={error} onRetry={reload} />;

  const whys = data.whys;
  const a = analyzeFiveWhys(data);
  const deepest = deepestAnswer(data);
  const steps = [
    { key: "problem", label: "The problem", done: has(data.problem) },
    { key: "whys", label: "Ask why", done: a.complete },
    { key: "root", label: "Root cause and fix", done: has(data.rootCause) },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || steps[0].key;
  const setWhy = (i, text) => update((d) => ({ ...d, whys: d.whys.map((w, j) => (j === i ? { ...w, text } : w)) }));

  function applySuggestion(s) {
    const text = String(s.action?.payload?.text || "").trim();
    if (!text) return false;
    if (s.action?.type === "add_why") {
      update((d) => {
        const at = d.whys.findIndex((w) => !has(w?.text));
        if (at >= 0) return { ...d, whys: d.whys.map((w, j) => (j === at ? { ...w, text } : w)) };
        return { ...d, whys: [...d.whys, { id: `w${Date.now()}`, text }] };
      });
      return true;
    }
    if (s.action?.type === "add_to_root_cause") {
      update((d) => ({ ...d, rootCause: appendText(d.rootCause, text) }));
      return true;
    }
    return false;
  }

  let answer = "Start with the problem.";
  if (has(data.rootCause)) answer = data.rootCause;
  else if (deepest) answer = `Deepest answer so far: ${deepest}`;

  return (
    <FrameworkFrame
      tool="five_whys"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`why-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Root cause"
          sub={a.complete ? "Traced to a root cause. Make sure the fix names who does what." : `${a.depth} of 5 whys answered. Keep going until the answer is something you can change.`}
        >
          <p className={`mt-1 whitespace-pre-line text-[17px] font-semibold leading-snug ${has(data.rootCause) || deepest ? "text-white" : "text-line-2"}`}>{answer}</p>
        </AnswerCard>

        <section id="why-problem" className={`${card} scroll-mt-4 p-4`}>
          <label className="flex flex-col gap-1">
            <span className="text-[15px] font-bold text-ink">The problem</span>
            <span className="text-[13px] text-ink-3">One specific fact, with a number if you have one.</span>
            <textarea rows={2} value={data.problem ?? ""} onChange={(e) => update((d) => ({ ...d, problem: e.target.value }))} className={`${area} mt-1`} />
          </label>
        </section>

        <section id="why-whys" aria-labelledby="why-h-whys" className={`${card} scroll-mt-4 p-4`}>
          <h2 id="why-h-whys" className="mb-3 text-[15px] font-bold text-ink">Ask why</h2>
          <ol className="flex flex-col gap-4">
            {whys.map((w, i) => (
              <WhyRow
                key={w?.id ?? i}
                n={i + 1}
                previous={String((i === 0 ? data.problem : whys[i - 1]?.text) ?? "").trim()}
                value={w?.text}
                onChange={(v) => setWhy(i, v)}
              />
            ))}
          </ol>
          <button type="button" className={`${btnGhost} ${btnSm} mt-3`} onClick={() => update((d) => ({ ...d, whys: [...d.whys, { id: `w${Date.now()}`, text: "" }] }))}>
            <Icon name="add" className="text-[16px]" /> Ask another why
          </button>
        </section>

        <section id="why-root" className={`${card} scroll-mt-4 p-4`}>
          <label className="flex flex-col gap-1">
            <span className="text-[15px] font-bold text-ink">Root cause and fix</span>
            <span className="text-[13px] text-ink-3">The cause your team can change, and what you'll do about it.</span>
            <textarea rows={3} value={data.rootCause ?? ""} onChange={(e) => update((d) => ({ ...d, rootCause: e.target.value }))} className={`${area} mt-1`} />
          </label>
        </section>
      </div>
    </FrameworkFrame>
  );
}
