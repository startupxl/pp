import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, Stat } from "../components/blocks";
import { card } from "../components/ui";
import { ELEMENTS, analyze7s, elementsFor, sample7s } from "./mckinsey7s/model";

const defaults = (stored) => ({ ...sample7s(), ...stored });
const COACH_ACTIONS = [{ type: "set_assessment", label: "Add to this element", payload: `{"element": one of ${JSON.stringify(ELEMENTS.map((e) => e.key))}, "text": "the text to add"}` }];
// Six around the centre, clockwise from the top; shared values in the middle.
const RING = ["strategy", "structure", "systems", "style", "staff", "skills"];
const pos = (i) => {
  const a = (i / 6) * 2 * Math.PI - Math.PI / 2;
  return { left: `${50 + Math.cos(a) * 36}%`, top: `${50 + Math.sin(a) * 36}%` };
};

export default function Mckinsey7s() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [active, setActive] = useState(null);

  if (loading || notFound || !data) return <FramePlaceholder tool="mckinsey_7s" loading={loading} error={error} onRetry={reload} />;

  const list = elementsFor(data);
  const a = analyze7s(data);
  const selected = list.find((e) => e.key === active) || list.find((e) => !e.complete) || list[0];

  function setElement(key, patch) {
    setActive(key); // keep the editor on this element after it's marked assessed
    update((d) => {
      const stored = Array.isArray(d.elements) ? d.elements : [];
      const i = stored.findIndex((e) => e?.key === key);
      const elements = i >= 0 ? stored.map((e, j) => (j === i ? { ...e, ...patch } : e)) : [...stored, { key, assessment: "", complete: false, ...patch }];
      return { ...d, elements };
    });
  }

  function applySuggestion(s) {
    const { element, text } = s.action?.payload || {};
    const t = String(text || "").trim();
    const el = list.find((e) => e.key === element);
    if (s.action?.type !== "set_assessment" || !el || !t) return false;
    setElement(el.key, { assessment: el.assessment ? `${el.assessment}\n${t}` : t });
    return true;
  }

  function Node({ e, style, centre }) {
    const on = selected.key === e.key;
    return (
      <button
        type="button"
        aria-pressed={on}
        onClick={() => setActive(e.key)}
        style={style}
        className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-0.5 rounded-full border-2 text-center text-[11px] font-semibold leading-tight shadow-[var(--shadow-card)] sm:text-xs ${
          centre ? "h-[30%] w-[30%]" : "h-[24%] w-[24%]"
        } ${on ? "border-accent ring-4 ring-accent-tint" : "border-transparent"} ${e.complete ? "bg-ink text-white" : "bg-bg text-ink ring-1 ring-line-2"}`}
      >
        <Icon name={e.complete ? "check" : e.icon} className="text-[18px]" />
        {e.label}
        <span className="sr-only">{e.complete ? ", assessed" : ", not assessed yet"}</span>
      </button>
    );
  }

  const centre = list.find((e) => e.key === "shared_values");

  return (
    <FrameworkFrame tool="mckinsey_7s" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
          <AnswerCard label="Assessed" value={`${a.complete} of 7`} sub={a.gaps.length ? `${a.tier}. Still to assess: ${a.gaps.join(", ").toLowerCase()}.` : `${a.tier}. All seven assessed.`} className="sm:col-span-2 xl:col-span-1" />
          <Stat label="Hard elements" value={`${a.hardComplete} of 3`} sub="strategy, structure, systems" />
          <Stat label="Soft elements" value={`${a.softComplete} of 4`} sub="shared values, style, staff, skills" />
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <section aria-labelledby="s7-map" className={`${card} p-4`}>
            <h2 id="s7-map" className="mb-1 text-[15px] font-semibold text-ink">The seven elements</h2>
            <p className="mb-2 text-[13px] text-ink-3">Select one to assess it. Dark means assessed.</p>
            <div className="relative mx-auto aspect-square w-full max-w-[380px]">
              <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
                {RING.map((k, i) => {
                  const p = { x: 50 + Math.cos((i / 6) * 2 * Math.PI - Math.PI / 2) * 36, y: 50 + Math.sin((i / 6) * 2 * Math.PI - Math.PI / 2) * 36 };
                  return RING.slice(i + 1).map((_, j) => {
                    const q = { x: 50 + Math.cos(((i + j + 1) / 6) * 2 * Math.PI - Math.PI / 2) * 36, y: 50 + Math.sin(((i + j + 1) / 6) * 2 * Math.PI - Math.PI / 2) * 36 };
                    return <line key={`${k}-${j}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="var(--color-line)" strokeWidth="0.4" />;
                  }).concat(<line key={`${k}-c`} x1={p.x} y1={p.y} x2="50" y2="50" stroke="var(--color-line-2)" strokeWidth="0.5" />);
                })}
              </svg>
              {RING.map((k, i) => <Node key={k} e={list.find((e) => e.key === k)} style={pos(i)} />)}
              <Node e={centre} style={{ left: "50%", top: "50%" }} centre />
            </div>
          </section>

          <section aria-labelledby="s7-edit" className={`${card} flex flex-col gap-3 p-4`}>
            <div className="flex items-start gap-2">
              <Icon name={selected.icon} className="mt-0.5 text-[20px] text-accent" />
              <div className="min-w-0 flex-1">
                <h2 id="s7-edit" className="text-[15px] font-semibold text-ink">{selected.label} <span className="text-[13px] font-normal text-ink-3">{selected.hard ? "hard element" : "soft element"}</span></h2>
                <p className="text-[13px] text-ink-3">{selected.question}</p>
              </div>
            </div>
            <textarea
              aria-label={`How ${selected.label.toLowerCase()} work today`}
              value={selected.assessment}
              onChange={(e) => setElement(selected.key, { assessment: e.target.value })}
              rows={8}
              placeholder="Describe how it works today, not the ideal. Note where it pulls against another element."
              className="w-full resize-y rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none"
            />
            <label className="flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={selected.complete} onChange={(e) => setElement(selected.key, { complete: e.target.checked })} className="h-4 w-4 accent-[var(--color-accent)]" />
              Assessed
            </label>
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
