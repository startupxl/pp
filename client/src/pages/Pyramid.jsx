import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, CheckList, LineField } from "../components/blocks";
import { btnGhost, btnSm, card } from "../components/ui";
import { has } from "../lib/text";
import { computeAudit, computeReadiness, withDefaults } from "./pyramid/model";

const COACH_ACTIONS = [
  { type: "add_evidence", label: "Add as evidence", payload: '{"argument": "exact argument heading", "text": "the evidence"}' },
];
const arr = (v) => (Array.isArray(v) ? v : []);
const field = "w-full rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function ArgumentColumn({ arg, n, onPatch, onEvidence, onAddEvidence, onRemoveEvidence }) {
  const evidence = arr(arg?.evidence);
  return (
    <section className={`${card} flex flex-col gap-2 p-4`}>
      <input
        aria-label={`Argument ${n} heading`}
        value={arg?.label ?? ""}
        placeholder={`Argument ${n}`}
        onChange={(e) => onPatch({ label: e.target.value })}
        className="w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-[15px] font-bold text-ink hover:border-line focus:border-accent focus:outline-none"
      />
      <textarea
        aria-label={`Argument ${n}`}
        rows={3}
        value={arg?.text ?? ""}
        placeholder="Why does this support the recommendation?"
        onChange={(e) => onPatch({ text: e.target.value })}
        className={`${field} resize-y`}
      />
      <p className="mt-1 text-[13px] font-semibold text-ink-2">Evidence</p>
      <ul className="flex flex-col gap-1.5">
        {evidence.map((ev, m) => (
          <li key={ev?.id ?? m} className="flex items-start gap-1.5">
            <LineField
              label={`Evidence ${n}.${m + 1}`}
              value={ev?.text}
              placeholder="A number, a source or an example"
              onChange={(v) => onEvidence(m, v)}
              className="w-0 flex-1 py-1.5"
            />
            <button type="button" aria-label={`Remove evidence ${n}.${m + 1}`} onClick={() => onRemoveEvidence(m)} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
              <Icon name="close" className="text-[18px]" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" aria-label={`Add evidence to argument ${n}`} onClick={onAddEvidence} className={`${btnGhost} ${btnSm} self-start`}>
        <Icon name="add" className="text-[16px]" /> Add evidence
      </button>
    </section>
  );
}

export default function Pyramid() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="pyramid" loading={loading} error={error} onRetry={reload} />;

  const args = arr(data.arguments);
  const audit = computeAudit(data);
  const readiness = computeReadiness(data);
  const steps = [
    { key: "answer", label: "Recommendation", done: has(data.answer) },
    { key: "arguments", label: "Arguments", done: args.length > 0 && args.every((a) => has(a?.text)) },
    { key: "evidence", label: "Evidence", done: args.some((a) => has(a?.text)) && audit.hierarchicalGrouping },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || steps[0].key;
  const patchArg = (i, fn) => update((d) => ({ ...d, arguments: arr(d.arguments).map((a, j) => (j === i ? fn(a) : a)) }));
  const addEvidence = (i, text) => patchArg(i, (a) => ({ ...a, evidence: [...arr(a.evidence), { id: `e${Date.now()}`, text }] }));

  function applySuggestion(s) {
    const wanted = String(s.action?.payload?.argument || "").trim().toLowerCase();
    const text = String(s.action?.payload?.text || "").trim();
    const i = args.findIndex((a) => String(a?.label || "").trim().toLowerCase() === wanted);
    if (s.action?.type !== "add_evidence" || i < 0 || !text) return false;
    addEvidence(i, text);
    return true;
  }

  return (
    <FrameworkFrame
      tool="pyramid"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`pyr-${k === "evidence" ? "arguments" : k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid items-start gap-3 md:grid-cols-[1fr_1.3fr]">
          <AnswerCard label="Readiness" value={readiness} unit="%" sub="Recommendation, arguments and evidence, together.">
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
              <div className="h-full rounded-full bg-glow-1" style={{ width: `${readiness}%` }} />
            </div>
          </AnswerCard>
          <CheckList
            label="Logic check"
            items={[
              { label: "Mutually exclusive", pass: audit.mutuallyExclusive, failText: "Two say the same", hint: "No two arguments repeat each other." },
              { label: "Collectively exhaustive", pass: audit.collectivelyExhaustive, failText: `${audit.gapCount} gap${audit.gapCount === 1 ? "" : "s"}`, hint: "At least three arguments, all written." },
              { label: "Every argument has evidence", pass: audit.hierarchicalGrouping, hint: "One number, source or example each." },
            ]}
          />
        </div>

        <section id="pyr-answer" className="scroll-mt-4 rounded-[16px] border-2 border-accent bg-accent-tint/40 p-4">
          <label className="flex flex-col gap-1">
            <span className="text-[15px] font-bold text-ink">Your recommendation</span>
            <span className="text-[13px] text-ink-3">The one answer your audience should walk away with.</span>
            <textarea rows={2} value={data.answer ?? ""} onChange={(e) => update((d) => ({ ...d, answer: e.target.value }))} className={`${field} mt-1 resize-y text-[15px]`} />
          </label>
        </section>

        <div id="pyr-arguments" className="grid scroll-mt-4 gap-3 md:grid-cols-3">
          {args.map((a, i) => (
            <ArgumentColumn
              key={a?.id ?? i}
              arg={a}
              n={i + 1}
              onPatch={(patch) => patchArg(i, (x) => ({ ...x, ...patch }))}
              onEvidence={(m, text) => patchArg(i, (x) => ({ ...x, evidence: arr(x.evidence).map((e, k) => (k === m ? { ...e, text } : e)) }))}
              onAddEvidence={() => addEvidence(i, "")}
              onRemoveEvidence={(m) => patchArg(i, (x) => ({ ...x, evidence: arr(x.evidence).filter((_, k) => k !== m) }))}
            />
          ))}
        </div>
      </div>
    </FrameworkFrame>
  );
}
